#ifndef SPOTIFY_WIFI_H
#define SPOTIFY_WIFI_H
/* Wi-Fi bring-up: the network modules, the connections saved in the PSP's
 * Network Settings tried one by one, and the system's own connection dialog
 * when none of them works. */

#define WIFI_NO_PROFILES (-112)
#define WIFI_FAILED      (-111)
#define WIFI_ABORTED     (-113)
#define WIFI_SWITCH_OFF  (-114)

/* Loads and starts the network stack once. Returns 0 or a firmware error. */
int wifi_init(void);
/* 1 while the stack is up (wifi_term undoes it). */
int wifi_ready(void);
/* 0 when the WLAN switch is off (PSP-1000 to 3000). */
int wifi_switch_on(void);
/* Tries every saved connection in turn until one gets an address, the
 * preferred one first (see wifi_prefer). status (optional) is told which
 * one; abort (optional) stops between steps. Returns 0 when connected,
 * WIFI_SWITCH_OFF at once when the WLAN switch is off, WIFI_NO_PROFILES,
 * WIFI_FAILED or WIFI_ABORTED. */
int wifi_connect_saved(const volatile int *abort, void (*status)(const char *message));
/* The saved connection to try first (the one that worked last time), or -1. */
void wifi_prefer(int id);
/* The saved connection that connected last, or -1 (also after the dialog,
 * which does not say which one it used). */
int wifi_last_profile(void);
/* 1 while the PSP has an address from the access point. */
int wifi_online(void);
/* The access-point state (PSP_NET_APCTL_STATE_*), or < 0; for logs. */
int wifi_state(void);
/* After the connection dropped: drops whatever is left of it and tries the
 * saved connections again. Same returns as wifi_connect_saved. */
int wifi_reconnect(const volatile int *abort);
/* Runs the system's "connect to an access point" dialog over the frames
 * draw() makes (called between render_gu_begin and render_gu_finish).
 * accept_circle: ○ confirms in the dialog. Returns 0 when connected. */
int wifi_dialog(void (*draw)(void), int accept_circle);
/* Disconnects and unloads the stack, if wifi_init brought it up. */
void wifi_term(void);

#endif
