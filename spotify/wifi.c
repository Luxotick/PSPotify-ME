#include "wifi.h"
#include "log.h"
#include "render_gu.h"
#include <pspkernel.h>
#include <pspnet.h>
#include <pspnet_apctl.h>
#include <pspnet_inet.h>
#include <pspnet_resolver.h>
#include <psputility.h>
#include <psputility_netconf.h>
#include <psputility_netmodules.h>
#include <psputility_netparam.h>
#include <pspwlan.h>
#include <stdio.h>
#include <string.h>

#define ERR_ALREADY_LOADED ((int)0x80110801)
#define ERR_ALREADY_INITED ((int)0x80410201)
#define APCTL_INFO_PROFILE_NAME 0
#define APCTL_INFO_IP 8
/* Per saved connection: give up after this long, or once it falls back to
 * DISCONNECTED after the first seconds (wrong key, out of range). */
#define CONNECT_TICKS 200u      /* x 100 ms */
#define GIVE_UP_TICKS 40u

static int stack_ready;
static int preferred_id = -1, last_id = -1;

void wifi_prefer(int id)
{
    preferred_id = id;
}

int wifi_last_profile(void)
{
    return last_id;
}

int wifi_init(void)
{
    if (stack_ready) return 0;
    int ret = sceUtilityLoadNetModule(PSP_NET_MODULE_COMMON);
    if (ret < 0 && ret != ERR_ALREADY_LOADED) return ret;
    ret = sceUtilityLoadNetModule(PSP_NET_MODULE_INET);
    if (ret < 0 && ret != ERR_ALREADY_LOADED) return ret;
    ret = sceNetInit(0x20000, 0x20, 0x1000, 0x20, 0x1000);
    if (ret < 0 && ret != ERR_ALREADY_INITED) return ret;
    ret = sceNetInetInit();
    if (ret < 0 && ret != ERR_ALREADY_INITED) return ret;
    ret = sceNetResolverInit();
    if (ret < 0 && ret != ERR_ALREADY_INITED) return ret;
    ret = sceNetApctlInit(0x1800, 0x30);
    if (ret < 0 && ret != ERR_ALREADY_INITED) return ret;
    stack_ready = 1;
    return 0;
}

int wifi_ready(void)
{
    return stack_ready;
}

int wifi_switch_on(void)
{
    return sceWlanGetSwitchState() != 0;
}

static int apctl_state(void)
{
    int state = PSP_NET_APCTL_STATE_DISCONNECTED;
    if (sceNetApctlGetState(&state) < 0) return -1;
    return state;
}

static void log_address(void)
{
    union SceNetApctlInfo info;
    memset(&info, 0, sizeof info);
    char name[64] = "";
    if (sceNetApctlGetInfo(APCTL_INFO_PROFILE_NAME, &info) >= 0)
        snprintf(name, sizeof name, " to \"%.40s\"", info.name);
    memset(&info, 0, sizeof info);
    if (sceNetApctlGetInfo(APCTL_INFO_IP, &info) >= 0) log_printf("Wi-Fi: connected%s (IP %s)\n", name, info.ip);
    else log_printf("Wi-Fi: connected%s\n", name);
}

/* Drops a half-made connection so the next profile starts clean. */
static void disconnect_and_wait(void)
{
    sceNetApctlDisconnect();
    for (int i = 0; i < 30 && apctl_state() > PSP_NET_APCTL_STATE_DISCONNECTED; ++i)
        sceKernelDelayThread(100000);
}

/* The name the profile has in the PSP's Network Settings. */
static void profile_name(int id, char *out, size_t cap)
{
    netData data;
    memset(&data, 0, sizeof data);
    if (sceUtilityGetNetParam(id, PSP_NETPARAM_NAME, &data) == 0 && data.asString[0]) {
        snprintf(out, cap, "%.40s", data.asString);
    } else {
        snprintf(out, cap, "connection %d", id);
    }
}

/* sceNetApctlConnect only accepts the request: the connection is made (or
 * not) afterwards, so each profile is followed until it has an address. */
static int try_profile(int id, const volatile int *abort)
{
    int ret = sceNetApctlConnect(id);
    if (ret < 0) {
        log_printf("Wi-Fi: profile %d: connect 0x%08X\n", id, (unsigned int)ret);
        return ret;
    }
    for (unsigned int tick = 0; tick < CONNECT_TICKS; ++tick) {
        if (abort && *abort) break;
        const int state = apctl_state();
        if (state < 0) break;
        if (state == PSP_NET_APCTL_STATE_GOT_IP) {
            log_address();
            return 0;
        }
        if (state == PSP_NET_APCTL_STATE_DISCONNECTED && tick > GIVE_UP_TICKS) break;
        sceKernelDelayThread(100000);
    }
    log_printf("Wi-Fi: profile %d did not connect\n", id);
    disconnect_and_wait();
    return WIFI_FAILED;
}

int wifi_connect_saved(const volatile int *abort, void (*status)(const char *message))
{
    if (apctl_state() == PSP_NET_APCTL_STATE_GOT_IP) return 0;
    int ids[11], count = 0;
    for (int i = 1; i <= 10; ++i)
        if (sceUtilityCheckNetParam(i) == 0) ids[count++] = i;
    if (count == 0 && sceUtilityCheckNetParam(0) == 0) ids[count++] = 0;
    if (count == 0) {
        log_printf("Wi-Fi: no saved connection\n");
        return WIFI_NO_PROFILES;
    }
    if (!wifi_switch_on()) {
        log_printf("Wi-Fi: the WLAN switch is off\n");
        return WIFI_SWITCH_OFF;
    }
    /* The one that worked last time first: usually it is the one in range. */
    for (int p = 1; p < count; ++p)
        if (ids[p] == preferred_id) {
            const int id = ids[p];
            memmove(&ids[1], &ids[0], sizeof ids[0] * (size_t)p);
            ids[0] = id;
            break;
        }
    for (int p = 0; p < count; ++p) {
        if (abort && *abort) return WIFI_ABORTED;
        char name[48], line[96];
        profile_name(ids[p], name, sizeof name);
        snprintf(line, sizeof line, "Connecting to %s\xE2\x80\xA6", name);
        if (status) status(line);
        log_printf("Wi-Fi: trying profile %d\n", ids[p]);
        if (try_profile(ids[p], abort) == 0) {
            last_id = ids[p];
            return 0;
        }
    }
    return abort && *abort ? WIFI_ABORTED : WIFI_FAILED;
}

int wifi_online(void)
{
    return apctl_state() == PSP_NET_APCTL_STATE_GOT_IP;
}

int wifi_state(void)
{
    return apctl_state();
}

int wifi_reconnect(const volatile int *abort)
{
    /* Also when it still has an address: then the connection is up but
     * nothing gets through it, and joining again is what helps. */
    if (apctl_state() != PSP_NET_APCTL_STATE_DISCONNECTED) disconnect_and_wait();
    return wifi_connect_saved(abort, NULL);
}

int wifi_dialog(void (*draw)(void), int accept_circle)
{
    /* The dialog reads these while it runs. */
    static pspUtilityNetconfData data;
    static struct pspUtilityNetconfAdhoc adhoc;
    memset(&data, 0, sizeof data);
    memset(&adhoc, 0, sizeof adhoc);
    data.base.size = sizeof data;
    sceUtilityGetSystemParamInt(PSP_SYSTEMPARAM_ID_INT_LANGUAGE, &data.base.language);
    data.base.buttonSwap = accept_circle ? PSP_UTILITY_ACCEPT_CIRCLE : PSP_UTILITY_ACCEPT_CROSS;
    /* Below the player (0x22), the stream fetch (0x24) and the access
     * point keepalive (0x26): at the usual 0x10-0x13 the dialog's font and
     * drawing work took the CPU from the audio, which skipped. */
    data.base.graphicsThread = 0x29;
    data.base.accessThread = 0x2B;
    data.base.fontThread = 0x2A;
    data.base.soundThread = 0x28;
    data.action = PSP_NETCONF_ACTION_CONNECTAP;
    data.adhocparam = &adhoc;

    const int ret = sceUtilityNetconfInitStart(&data);
    if (ret < 0) {
        log_printf("Wi-Fi: connection dialog did not start (0x%08X)\n", (unsigned int)ret);
        return ret;
    }
    for (int done = 0, seen = 0; !done; ) {
        render_gu_begin();
        if (draw) draw();
        render_gu_finish();
        const int status = sceUtilityNetconfGetStatus();
        if (status != PSP_UTILITY_DIALOG_NONE) seen = 1;
        switch (status) {
        case PSP_UTILITY_DIALOG_VISIBLE:
            sceUtilityNetconfUpdate(1);
            break;
        case PSP_UTILITY_DIALOG_QUIT:
            sceUtilityNetconfShutdownStart();
            break;
        case PSP_UTILITY_DIALOG_NONE:
            done = seen;
            break;
        default:
            break;
        }
        render_gu_present();
    }
    if (apctl_state() == PSP_NET_APCTL_STATE_GOT_IP) {
        log_address();
        return 0;
    }
    log_printf("Wi-Fi: connection dialog closed without a connection (result %d)\n", data.base.result);
    return WIFI_FAILED;
}

void wifi_term(void)
{
    if (!stack_ready) return;
    sceNetApctlDisconnect();
    sceNetApctlTerm();
    sceNetResolverTerm();
    sceNetInetTerm();
    sceNetTerm();
    sceUtilityUnloadNetModule(PSP_NET_MODULE_INET);
    sceUtilityUnloadNetModule(PSP_NET_MODULE_COMMON);
    stack_ready = 0;
}
