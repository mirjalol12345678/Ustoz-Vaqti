// script.js
"use strict";

/*
  Ustoz Bell App
  - localStorage: darslar saqlanadi
  - Timer: vaqt har sekund tekshiriladi
  - Audio API: qongiroq tovushi chaladi
  - Har bir dars uchun faqat 1 marta chalinadi
*/

const STORAGE_KEY = "ustoz_bell_lessons_v2";
const SETTINGS_KEY = "ustoz_bell_settings_v2";
const CHECK_INTERVAL_MS = 1500;
const LOW_PERFORMANCE_CHECK_INTERVAL_MS = 4000;
const TOP_TOAST_DURATION_MS = 4400;
const MAX_ACTIVE_TOP_TOASTS = 3;
const TOP_TOAST_STAGGER_MS = 180;
const BELL_DURATION_SECONDS = 15;
const BELL_GRACE_MINUTES = 1;
const MAX_OUTPUT_GAIN = 1;
const BELL_FADE_OUT_MS = 120;
const MAX_RINGTONE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_PROFILE_PHOTO_SIDE = 420;
const PROFILE_PHOTO_QUALITY = 0.82;
const SUBSCRIPTION_CACHE_KEY = "ustoz_subscription_cache_v1";
const SUBSCRIPTION_API_STORAGE_KEY = "ustoz_api_base";
const SUBSCRIPTION_API_LAST_GOOD_KEY = "ustoz_api_last_good";
const PENDING_CLIENT_REGISTER_KEY = "ustoz_pending_client_register_v1";
const PENDING_REDEEM_QUEUE_KEY = "ustoz_pending_redeem_queue_v1";
const LOCAL_REDEEMED_CODES_KEY = "ustoz_local_redeemed_codes_v1";
const ACTIVATED_USER_ID_KEY = "ustoz_activated_user_id_v1";
const MANUAL_SUBSCRIPTION_SNAPSHOT_KEY = "ustoz_manual_subscription_snapshot_v1";
const PENDING_CLIENT_REGISTER_RETRY_MS = 5 * 1000;
const SUBSCRIPTION_RECHECK_MS = 5 * 60 * 1000;
const SUBSCRIPTION_INACTIVE_POLL_MS = 15 * 1000;
const SUBSCRIPTION_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SUBSCRIPTION_REQUEST_TIMEOUT_MS = 3000;
const SUBSCRIPTION_CHECK_WATCHDOG_MS = 12000;
const OFFLINE_FALLBACK_DAYS = 30;
const CLIENT_REGISTER_HEARTBEAT_MS = 30 * 1000;
const SUPPORT_CONTACT = "@obidjonovww";
// Talab bo'yicha obuna blokirovkasi o'chirilgan: ism kiritilgach ilova to'g'ridan-to'g'ri ishlaydi.
const DISABLE_SUBSCRIPTION_GATE = true;
const ACCESS_LICENSE_KEY = "ustoz_access_license_v1";
const ACCESS_USAGE_SAVE_INTERVAL_MS = 15000;
const ACCESS_USAGE_TICK_CAP_MS = 30000;
const ACCESS_CODE_RULES = Object.freeze({
  "0809": { key: "lifetime", lifetime: true, durationMs: 0, label: "Butun umr" },
  "1111": { key: "month_1", lifetime: false, durationMs: 30 * ONE_DAY_MS, label: "1 oy" },
  "7777": { key: "days_7", lifetime: false, durationMs: 7 * ONE_DAY_MS, label: "7 kun" },
  "1212": { key: "hour_1", lifetime: false, durationMs: 60 * 60 * 1000, label: "1 soat" }
});
const QUICK_PLANNER_KEY = "ustoz_quick_planner_v1";
const QUICK_BREAK_MINUTES = 5;
const QUICK_FIRST_SHIFT_START = "08:00";
const QUICK_SECOND_SHIFT_START_BY_MODE = {
  40: "12:30",
  45: "13:05"
};
const QUICK_SECOND_SHIFT_END = "21:00";
const QUICK_MAX_FIRST_SHIFT_PERIODS = 14;
const QUICK_MAX_SECOND_SHIFT_PERIODS = 6;
const WEEKDAY_LABELS_UZ_LONG = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const WEEKDAY_LABELS_UZ_SHORT = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
const MONTH_LABELS_UZ_LONG = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentyabr",
  "oktyabr",
  "noyabr",
  "dekabr"
];
const MONTH_LABELS_UZ_SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const SUBSCRIPTION_API_BASE = resolveSubscriptionApiBase();
let activeSubscriptionApiBase = SUBSCRIPTION_API_BASE;
const ALLOW_LOCAL_DEV_BYPASS = false;

const DEFAULT_SETTINGS = {
  teacherName: "Ustoz",
  teacherPhoto: "",
  hasOnboarded: false,
  language: "uz",
  theme: "light",
  volume: 100,
  bellDuration: 15,
  vibration: true,
  notifications: true,
  weeklyMasterEnabled: true,
  useCustomRingtone: false,
  ringtoneData: "",
  allowSilentOverride: false,
  visualAlert: true,
  premiumFx: true,
  autoPerformanceApplied: false,
  autoClearEnded: false
};

const I18N = {
  uz: {
    header_eyebrow: "Ustoz ilovasi",
    app_title: "Ustoz Dasturi",
    settings_open: "Sozlamalar",
    stats_subtitle: "Bugungi statistika",
    stats_total: "Jami",
    stats_upcoming: "Kutilmoqda",
    stats_active: "Faol",
    stats_ended: "Tugagan",
    new_lesson_title: "Yangi dars",
    class_name_label: "Sinf nomi",
    class_name_placeholder: "Masalan: 7-A",
    start_time_label: "Boshlanish vaqti",
    end_time_label: "Tugash vaqti",
    lesson_add: "Darsni qo'shish",
    lesson_edit_save: "Darsni saqlash",
    lesson_edit_cancel: "Bekor qilish",
    sound_hint: "Qo'ng'iroq ovozi uchun bir marta ekranga teging.",
    lessons_title: "Darslar",
    clear_ended: "Tugaganlarni tozalash",
    empty_state: "Hozircha darslar yo'q.",
    today_label: "Bugun",
    settings_title: "Sozlamalar",
    teacher_name_label: "Ustoz ismi",
    teacher_photo_label: "Ustoz rasmi",
    remove_photo: "Rasmni o'chirish",
    language_label: "Til",
    theme_label: "Mavzu",
    theme_light: "Yorug'",
    theme_dark: "Qorong'i",
    volume_label: "Qo'ng'iroq ovozi",
    duration_label: "Qo'ng'iroq davomiyligi",
    vibration_label: "Vibratsiya",
    notifications_label: "Bildirishnomalar",
    auto_clear_label: "Tugagan darslarni avtomatik tozalash",
    save_settings: "Saqlash",
    reset_settings: "Standart holat",
    bell_label: "Qo'ng'iroq",
    stop_bell: "Qo'ng'iroqni o'chirish",
    close_modal: "Yopish",
    status_upcoming: "Kutilmoqda",
    status_active: "Faol",
    status_ended_rung: "Qo'ng'iroq chaldi",
    status_ended: "Tugagan",
    msg_fill_all: "Barcha maydonlarni to'ldiring.",
    msg_bad_time: "Tugash vaqti boshlanishdan keyin bo'lishi kerak.",
    msg_saved: "Dars saqlandi.",
    msg_updated: "Dars yangilandi.",
    msg_deleted: "Dars o'chirildi.",
    msg_no_ended: "Tugagan dars topilmadi.",
    msg_cleared: "Tugagan darslar tozalandi.",
    msg_settings_saved: "Sozlamalar saqlandi.",
    msg_settings_reset: "Sozlamalar standart holatga qaytdi.",
    msg_storage_error: "localStorage saqlashda xatolik.",
    msg_audio_not_supported: "Brauzer Audio API ni qo'llab-quvvatlamaydi.",
    msg_lesson_started: "Dars boshlandi",
    break_title: "Tanaffus",
    break_text: "{{className}} darsi tugadi"
  },
  ru: {
    header_eyebrow: "Приложение учителя",
    app_title: "Приложение учителя",
    settings_open: "Настройки",
    stats_subtitle: "Статистика за сегодня",
    stats_total: "Всего",
    stats_upcoming: "Ожидается",
    stats_active: "Идет",
    stats_ended: "Завершено",
    new_lesson_title: "Новый урок",
    class_name_label: "Класс",
    class_name_placeholder: "Например: 7-A",
    start_time_label: "Начало",
    end_time_label: "Окончание",
    lesson_add: "Добавить урок",
    lesson_edit_save: "Сохранить урок",
    lesson_edit_cancel: "Отмена",
    sound_hint: "Для звука звонка один раз коснитесь экрана.",
    lessons_title: "Уроки",
    clear_ended: "Очистить завершенные",
    empty_state: "Пока нет уроков.",
    today_label: "Сегодня",
    settings_title: "Настройки",
    teacher_name_label: "Имя учителя",
    teacher_photo_label: "Фото учителя",
    remove_photo: "Удалить фото",
    language_label: "Язык",
    theme_label: "Тема",
    theme_light: "Светлая",
    theme_dark: "Темная",
    volume_label: "Громкость звонка",
    duration_label: "Длительность звонка",
    vibration_label: "Вибрация",
    notifications_label: "Уведомления",
    auto_clear_label: "Автоочистка завершенных уроков",
    save_settings: "Сохранить",
    reset_settings: "Сбросить",
    bell_label: "Звонок",
    stop_bell: "Остановить звонок",
    close_modal: "Закрыть",
    status_upcoming: "Ожидается",
    status_active: "Идет",
    status_ended_rung: "Звонок был",
    status_ended: "Завершено",
    msg_fill_all: "Заполните все поля.",
    msg_bad_time: "Время окончания должно быть позже начала.",
    msg_saved: "Урок сохранен.",
    msg_updated: "Урок обновлен.",
    msg_deleted: "Урок удален.",
    msg_no_ended: "Завершенных уроков нет.",
    msg_cleared: "Завершенные уроки очищены.",
    msg_settings_saved: "Настройки сохранены.",
    msg_settings_reset: "Настройки сброшены.",
    msg_storage_error: "Ошибка сохранения localStorage.",
    msg_audio_not_supported: "Браузер не поддерживает Audio API.",
    msg_lesson_started: "Урок начался",
    break_title: "Перемена",
    break_text: "Урок {{className}} завершен"
  },
  en: {
    header_eyebrow: "Teacher Web App",
    app_title: "Teacher App",
    settings_open: "Settings",
    stats_subtitle: "Today's stats",
    stats_total: "Total",
    stats_upcoming: "Upcoming",
    stats_active: "Active",
    stats_ended: "Ended",
    new_lesson_title: "New lesson",
    class_name_label: "Class name",
    class_name_placeholder: "Example: 7-A",
    start_time_label: "Start time",
    end_time_label: "End time",
    lesson_add: "Add lesson",
    lesson_edit_save: "Save lesson",
    lesson_edit_cancel: "Cancel",
    sound_hint: "Tap once to enable bell sound.",
    lessons_title: "Lessons",
    clear_ended: "Clear ended",
    empty_state: "No lessons yet.",
    today_label: "Today",
    settings_title: "Settings",
    teacher_name_label: "Teacher name",
    teacher_photo_label: "Teacher photo",
    remove_photo: "Remove photo",
    language_label: "Language",
    theme_label: "Theme",
    theme_light: "Light",
    theme_dark: "Dark",
    volume_label: "Bell volume",
    duration_label: "Bell duration",
    vibration_label: "Vibration",
    notifications_label: "Notifications",
    auto_clear_label: "Auto clear ended lessons",
    save_settings: "Save",
    reset_settings: "Reset",
    bell_label: "Bell",
    stop_bell: "Stop bell",
    close_modal: "Close",
    status_upcoming: "Upcoming",
    status_active: "Active",
    status_ended_rung: "Bell played",
    status_ended: "Ended",
    msg_fill_all: "Fill all fields.",
    msg_bad_time: "End time must be after start time.",
    msg_saved: "Lesson saved.",
    msg_updated: "Lesson updated.",
    msg_deleted: "Lesson deleted.",
    msg_no_ended: "No ended lessons found.",
    msg_cleared: "Ended lessons cleared.",
    msg_settings_saved: "Settings saved.",
    msg_settings_reset: "Settings reset.",
    msg_storage_error: "localStorage save error.",
    msg_audio_not_supported: "Browser does not support Audio API.",
    msg_lesson_started: "Lesson started",
    break_title: "Break",
    break_text: "{{className}} lesson ended"
  }
};

Object.assign(I18N.uz, {
  visual_alert_label: "Vizual ogohlantirish",
  premium_fx_label: "Silliq animatsiyalar"
});

Object.assign(I18N.ru, {
  visual_alert_label: "Visual alert",
  premium_fx_label: "Premium animations"
});

Object.assign(I18N.en, {
  visual_alert_label: "Visual alert",
  premium_fx_label: "Premium animations"
});

Object.assign(I18N.uz, {
  msg_storage_unavailable: "Brauzer saqlashga ruxsat bermadi.",
  msg_settings_saved_photo_removed: "Sozlamalar saqlandi, lekin rasm hajmi katta bo'lgani uchun olib tashlandi."
});

Object.assign(I18N.ru, {
  msg_storage_unavailable: "Storage is not available in this browser.",
  msg_settings_saved_photo_removed: "Settings saved, but photo was removed because it was too large."
});

Object.assign(I18N.en, {
  msg_storage_unavailable: "Storage is not available in this browser.",
  msg_settings_saved_photo_removed: "Settings saved, but photo was removed because it was too large."
});

Object.assign(I18N.uz, {
  welcome_title: "Xush kelibsiz",
  welcome_text: "Ism va aktivatsiya kodini kiriting.",
  welcome_name_label: "Ismingiz",
  welcome_name_placeholder: "Masalan: Mirjalol ustoz",
  welcome_password_label: "Aktivatsiya kodi",
  welcome_password_placeholder: "Masalan: 1234",
  welcome_continue: "Boshlash",
  msg_enter_name: "Iltimos, ismingizni kiriting.",
  msg_enter_password: "Iltimos, aktivatsiya kodini kiriting.",
  msg_wrong_password: "Kod noto'g'ri. To'g'ri kod oling.",
  msg_code_expired: "Aktivatsiya muddati tugadi. Yangi kod kiriting."
});

Object.assign(I18N.ru, {
  welcome_title: "Welcome",
  welcome_text: "Enter your name to continue.",
  welcome_name_label: "Your name",
  welcome_name_placeholder: "Example: Teacher Mirjalol",
  welcome_password_label: "Activation code",
  welcome_password_placeholder: "Example: 1234",
  welcome_continue: "Start",
  msg_enter_name: "Please enter your name.",
  msg_enter_password: "Please enter activation code.",
  msg_wrong_password: "Activation code is incorrect.",
  msg_code_expired: "Activation expired. Enter a new code."
});

Object.assign(I18N.en, {
  welcome_title: "Welcome",
  welcome_text: "Enter your name to continue.",
  welcome_name_label: "Your name",
  welcome_name_placeholder: "Example: Teacher Mirjalol",
  welcome_password_label: "Activation code",
  welcome_password_placeholder: "Example: 1234",
  welcome_continue: "Start",
  msg_enter_name: "Please enter your name.",
  msg_enter_password: "Please enter activation code.",
  msg_wrong_password: "Activation code is incorrect.",
  msg_code_expired: "Activation expired. Enter a new code."
});

Object.assign(I18N.uz, {
  subscription_title: "Obuna nazorati",
  subscription_checking_title: "Obuna tekshirilmoqda...",
  subscription_checking_text: "Iltimos, biroz kuting.",
  subscription_inactive_title: "Obuna faol emas",
  subscription_inactive_text: `Ilovani ishlatish uchun pul to'lash kerak. To'lovdan keyin admin paneldan yoqiladi. Admin: ${SUPPORT_CONTACT}`,
  subscription_expired_title: "Obuna muddati tugagan",
  subscription_expired_text: `Obuna tugadi. To'lovdan keyin admin paneldan muddat uzaytiriladi. Admin: ${SUPPORT_CONTACT}`,
  subscription_server_error_title: "Obuna faol emas",
  subscription_server_error_text: "Serverga ulanib bo'lmadi. Internetni tekshiring va qayta urinib ko'ring.",
  subscription_telegram_required_title: "Obuna faol emas",
  subscription_telegram_required_text: `Ilovani ishlatish uchun pul to'lash kerak. Admin: ${SUPPORT_CONTACT}`,
  subscription_api_missing_title: "Server sozlanmagan",
  subscription_api_missing_text: "Server manzili topilmadi. Admin bilan bog'laning.",
  subscription_retry: "Qayta tekshirish",
  subscription_user_id: "Telegram ID",
  subscription_active_until: "Faol muddati",
  subscription_days_left: "Qolgan kun",
  subscription_lifetime: "Butun umr faol",
  subscription_using_cache: "Vaqtinchalik offline rejim (oxirgi faol tekshiruv)",
  subscription_required_short: "Obuna kerak",
  subscription_id_hint: "Foydalanuvchi ID ni adminga yuboring. Admin ID bilan qidirib muddat beradi.",
  subscription_server_label: "Server manzili",
  subscription_server_placeholder: "Masalan: http://10.13.153.37:8787",
  subscription_server_test: "Serverni ulash",
  subscription_copy_id: "ID nusxalash"
});

Object.assign(I18N.ru, {
  subscription_title: "Subscription",
  subscription_checking_title: "Checking subscription...",
  subscription_checking_text: "Please wait.",
  subscription_inactive_title: "Subscription inactive",
  subscription_inactive_text: `Payment is required. Admin enables your access after payment. Contact: ${SUPPORT_CONTACT}`,
  subscription_expired_title: "Subscription expired",
  subscription_expired_text: `Subscription expired. Admin can extend it after payment. Contact: ${SUPPORT_CONTACT}`,
  subscription_server_error_title: "Subscription inactive",
  subscription_server_error_text: "Unable to connect to server. Check internet and try again.",
  subscription_telegram_required_title: "Subscription inactive",
  subscription_telegram_required_text: `App requires payment. Contact admin: ${SUPPORT_CONTACT}`,
  subscription_api_missing_title: "Server not configured",
  subscription_api_missing_text: "Server URL is not configured. Contact admin.",
  subscription_retry: "Retry",
  subscription_user_id: "Telegram ID",
  subscription_active_until: "Active until",
  subscription_days_left: "Days left",
  subscription_lifetime: "Lifetime active",
  subscription_using_cache: "Temporary offline mode (last active check)",
  subscription_required_short: "Subscription required",
  subscription_id_hint: "Send your user ID to admin. Admin can find you by ID and set subscription time.",
  subscription_server_label: "Server URL",
  subscription_server_placeholder: "Example: http://10.13.153.37:8787",
  subscription_server_test: "Connect server",
  subscription_copy_id: "Copy ID"
});

Object.assign(I18N.en, {
  subscription_title: "Subscription",
  subscription_checking_title: "Checking subscription...",
  subscription_checking_text: "Please wait.",
  subscription_inactive_title: "Subscription inactive",
  subscription_inactive_text: `Payment is required. Admin enables your access after payment. Contact: ${SUPPORT_CONTACT}`,
  subscription_expired_title: "Subscription expired",
  subscription_expired_text: `Subscription expired. Admin can extend it after payment. Contact: ${SUPPORT_CONTACT}`,
  subscription_server_error_title: "Subscription inactive",
  subscription_server_error_text: "Unable to connect to server. Check internet and try again.",
  subscription_telegram_required_title: "Subscription inactive",
  subscription_telegram_required_text: `App requires payment. Contact admin: ${SUPPORT_CONTACT}`,
  subscription_api_missing_title: "Server not configured",
  subscription_api_missing_text: "Server URL is not configured. Contact admin.",
  subscription_retry: "Retry",
  subscription_user_id: "Telegram ID",
  subscription_active_until: "Active until",
  subscription_days_left: "Days left",
  subscription_lifetime: "Lifetime active",
  subscription_using_cache: "Temporary offline mode (last active check)",
  subscription_required_short: "Subscription required",
  subscription_id_hint: "Send your user ID to admin. Admin can find you by ID and set subscription time.",
  subscription_server_label: "Server URL",
  subscription_server_placeholder: "Example: http://10.13.153.37:8787",
  subscription_server_test: "Connect server",
  subscription_copy_id: "Copy ID"
});

Object.assign(I18N.uz, {
  subscription_subscribe: "Telegram"
});

Object.assign(I18N.ru, {
  subscription_subscribe: "Telegram"
});

Object.assign(I18N.en, {
  subscription_subscribe: "Telegram"
});

Object.assign(I18N.uz, {
  server_api_label: "Server manzili",
  server_api_placeholder: "Masalan: http://10.13.153.37:8787",
  server_test: "Serverni tekshirish",
  msg_server_invalid: "Server manzili noto'g'ri.",
  msg_server_checking: "Server tekshirilmoqda...",
  msg_server_ok: "Server ulandi: {{base}}",
  msg_server_failed: "Serverga ulanib bo'lmadi. Manzil yoki tarmoqni tekshiring.",
  msg_id_copied: "ID nusxalandi.",
  msg_id_missing: "ID topilmadi."
});

Object.assign(I18N.ru, {
  server_api_label: "Server URL",
  server_api_placeholder: "Example: http://10.13.153.37:8787",
  server_test: "Test server",
  msg_server_invalid: "Server URL is invalid.",
  msg_server_checking: "Checking server...",
  msg_server_ok: "Server connected: {{base}}",
  msg_server_failed: "Unable to connect to server.",
  msg_id_copied: "ID copied.",
  msg_id_missing: "ID not found."
});

Object.assign(I18N.en, {
  server_api_label: "Server URL",
  server_api_placeholder: "Example: http://10.13.153.37:8787",
  server_test: "Test server",
  msg_server_invalid: "Server URL is invalid.",
  msg_server_checking: "Checking server...",
  msg_server_ok: "Server connected: {{base}}",
  msg_server_failed: "Unable to connect to server.",
  msg_id_copied: "ID copied.",
  msg_id_missing: "ID not found."
});

Object.assign(I18N.uz, {
  subscription_code_label: "Aktivatsiya kodi",
  subscription_code_placeholder: "Admin yuborgan kodni kiriting",
  subscription_code_apply: "Davom etish",
  subscription_manual_mode: "Admin panel orqali yoqilgan",
  msg_code_required: "Aktivatsiya kodini kiriting.",
  msg_code_invalid: "Aktivatsiya kodi noto'g'ri.",
  msg_code_used: "Bu kod allaqachon ishlatilgan.",
  msg_code_network: "Serverga ulanib bo'lmadi. Internet yoki serverni tekshiring.",
  msg_code_offline_enabled: "Server yo'q. Kod lokal yoqildi (30 kun).",
  msg_code_user_mismatch: "Bu kod boshqa foydalanuvchi uchun.",
  msg_code_expired: "Kod muddati tugagan.",
  msg_code_success: "Obuna yoqildi: {{endAt}}"
});

Object.assign(I18N.ru, {
  subscription_code_label: "Activation code",
  subscription_code_placeholder: "Paste code from admin",
  subscription_code_apply: "Continue",
  subscription_manual_mode: "Activated from admin panel",
  msg_code_required: "Enter activation code.",
  msg_code_invalid: "Activation code is invalid.",
  msg_code_used: "This code is already used.",
  msg_code_network: "Unable to reach server. Enter server as IP or http://IP:8787.",
  msg_code_offline_enabled: "Server unreachable. Code enabled locally (30 days).",
  msg_code_user_mismatch: "This code is for another user.",
  msg_code_expired: "Activation code has expired.",
  msg_code_success: "Subscription activated: {{endAt}}"
});

Object.assign(I18N.en, {
  subscription_code_label: "Activation code",
  subscription_code_placeholder: "Paste code from admin",
  subscription_code_apply: "Continue",
  subscription_manual_mode: "Activated from admin panel",
  msg_code_required: "Enter activation code.",
  msg_code_invalid: "Activation code is invalid.",
  msg_code_used: "This code is already used.",
  msg_code_network: "Unable to reach server. Enter server as IP or http://IP:8787.",
  msg_code_offline_enabled: "Server unreachable. Code enabled locally (30 days).",
  msg_code_user_mismatch: "This code is for another user.",
  msg_code_expired: "Activation code has expired.",
  msg_code_success: "Subscription activated: {{endAt}}"
});

Object.assign(I18N.uz, {
  comfort_status_eyebrow: "Qulay boshqaruv",
  comfort_go_quick: "Tez jadval",
  comfort_go_manual: "Qo'lda qo'shish",
  comfort_go_lessons: "Darslar",
  comfort_idle_title: "Bugungi darslar tayyor",
  comfort_idle_text: "Tez jadval yoki qo'lda qo'shishdan foydalaning.",
  comfort_active_prefix: "Hozirgi dars",
  comfort_next_prefix: "Keyingi dars",
  comfort_day_done_title: "Bugungi darslar yakunlandi",
  comfort_day_done_text: "Yangi darslarni oldindan yoqib qo'ying.",
  comfort_countdown_start: "Boshlanishigacha",
  comfort_countdown_end: "Tugashigacha",
  comfort_countdown_none: "Bugun uchun tayyor"
});

Object.assign(I18N.ru, {
  comfort_status_eyebrow: "Comfort controls",
  comfort_go_quick: "Quick schedule",
  comfort_go_manual: "Manual add",
  comfort_go_lessons: "Lessons",
  comfort_idle_title: "Today's lessons are ready",
  comfort_idle_text: "Use quick schedule or manual add.",
  comfort_active_prefix: "Current lesson",
  comfort_next_prefix: "Next lesson",
  comfort_day_done_title: "Today's lessons are finished",
  comfort_day_done_text: "Prepare tomorrow's lessons in advance.",
  comfort_countdown_start: "Starts in",
  comfort_countdown_end: "Ends in",
  comfort_countdown_none: "Ready for today"
});

Object.assign(I18N.en, {
  comfort_status_eyebrow: "Comfort controls",
  comfort_go_quick: "Quick schedule",
  comfort_go_manual: "Manual add",
  comfort_go_lessons: "Lessons",
  comfort_idle_title: "Today's lessons are ready",
  comfort_idle_text: "Use quick schedule or manual add.",
  comfort_active_prefix: "Current lesson",
  comfort_next_prefix: "Next lesson",
  comfort_day_done_title: "Today's lessons are finished",
  comfort_day_done_text: "Prepare tomorrow's lessons in advance.",
  comfort_countdown_start: "Starts in",
  comfort_countdown_end: "Ends in",
  comfort_countdown_none: "Ready for today"
});

// Ilova to'liq o'zbekcha ishlashi uchun barcha fallback tillar ham uz lug'atiga tenglanadi.
I18N.ru = { ...I18N.uz };
I18N.en = { ...I18N.uz };

const state = {
  lessons: [],
  settings: { ...DEFAULT_SETTINGS },
  subscription: {
    checking: false,
    active: false,
    reason: "checking",
    endAt: "",
    userId: "",
    remainingDays: 0,
    lifetime: false,
    manual: false,
    apiBase: SUBSCRIPTION_API_BASE,
    usingCache: false
  },
  access: {
    active: false,
    lifetime: false,
    remainingMs: 0,
    planKey: "",
    codeUsed: "",
    activatedAt: "",
    updatedAt: ""
  },
  audioContext: null,
  lastMinuteKey: "",
  wakeLock: null,
  softClipCurve: null,
  activeBellNode: null,
  activeBellAudio: null,
  activeBellTimeoutId: null,
  activeVisualAlertTimeoutId: null,
  isVisualAlertVisible: false,
  bellAlertQueue: [],
  isBellModalOpen: false,
  editingLessonId: null,
  quickPlanner: {
    mode: 40,
    entries: {},
    lastSyncedDateKey: ""
  },
  lessonCheckTimerId: null,
  subscriptionTimerId: null,
  pendingRegisterTimerId: null,
  clientHeartbeatTimerId: null,
  themeShiftTimerId: null,
  subscriptionRequestId: 0,
  subscriptionWatchdogId: null,
  isLowPerformanceDevice: false,
  isFlushingPendingRegister: false,
  isFlushingPendingRedeem: false,
  accessLastTickMs: 0,
  accessLastSaveMs: 0,
  accessDirty: false,
  pagerSnapTimerId: null,
  autoLiftTimerId: null,
  appPager: null,
  appPages: [],
  settingsPageMode: false,
  toastQueue: [],
  activeToastEl: null,
  activeToastTimerId: null,
  activeToasts: [],
  toastSeq: 0,
  lastToastKey: "",
  lastToastAt: 0
};

const ui = {
  subscriptionModal: document.getElementById("subscriptionModal"),
  subscriptionTitle: document.getElementById("subscriptionTitle"),
  subscriptionText: document.getElementById("subscriptionText"),
  subscriptionMeta: document.getElementById("subscriptionMeta"),
  subscriptionHint: document.getElementById("subscriptionHint"),
  subscriptionBadge: document.getElementById("subscriptionBadge"),
  subscriptionServerApiInput: document.getElementById("subscriptionServerApiInput"),
  subscriptionTestServerBtn: document.getElementById("subscriptionTestServerBtn"),
  subscriptionCodeInput: document.getElementById("subscriptionCodeInput"),
  applySubscriptionCodeBtn: document.getElementById("applySubscriptionCodeBtn"),
  retrySubscriptionBtn: document.getElementById("retrySubscriptionBtn"),
  copySubscriptionIdBtn: document.getElementById("copySubscriptionIdBtn"),
  contactSubscriptionBtn: document.getElementById("contactSubscriptionBtn"),
  welcomeModal: document.getElementById("welcomeModal"),
  welcomeForm: document.getElementById("welcomeForm"),
  welcomeNameInput: document.getElementById("welcomeNameInput"),
  welcomePasswordInput: document.getElementById("welcomePasswordInput"),
  welcomeError: document.getElementById("welcomeError"),
  form: document.getElementById("lessonForm"),
  className: document.getElementById("className"),
  startTime: document.getElementById("startTime"),
  endTime: document.getElementById("endTime"),
  weekdaySelect: document.getElementById("weekdaySelect"),
  repeatWeeklyToggle: document.getElementById("repeatWeeklyToggle"),
  roomInput: document.getElementById("roomInput"),
  notesInput: document.getElementById("notesInput"),
  lessonList: document.getElementById("lessonList"),
  emptyState: document.getElementById("emptyState"),
  template: document.getElementById("lessonItemTemplate"),
  quickAddClassInput: document.getElementById("quickAddClassInput"),
  quickAddStartInput: document.getElementById("quickAddStartInput"),
  quickAddEndInput: document.getElementById("quickAddEndInput"),
  quickAddWeekdaySelect: document.getElementById("quickAddWeekdaySelect"),
  quickAddRoomInput: document.getElementById("quickAddRoomInput"),
  quickAddNotesInput: document.getElementById("quickAddNotesInput"),
  quickAddLessonBtn: document.getElementById("quickAddLessonBtn"),
  clearEndedBtn: document.getElementById("clearEndedBtn"),
  submitLessonBtn: document.getElementById("submitLessonBtn"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  formMessage: document.getElementById("formMessage"),
  liveClock: document.getElementById("liveClock"),
  todayDate: document.getElementById("todayDate"),
  soundHint: document.getElementById("soundHint"),
  statTotal: document.getElementById("statTotal"),
  statUpcoming: document.getElementById("statUpcoming"),
  statActive: document.getElementById("statActive"),
  statEnded: document.getElementById("statEnded"),
  teacherAvatar: document.getElementById("teacherAvatar"),
  teacherAvatarFallback: document.getElementById("teacherAvatarFallback"),
  teacherNameDisplay: document.getElementById("teacherNameDisplay"),
  comfortStatusTitle: document.getElementById("comfortStatusTitle"),
  comfortStatusText: document.getElementById("comfortStatusText"),
  comfortStatusCountdown: document.getElementById("comfortStatusCountdown"),
  comfortGoQuickBtn: document.getElementById("comfortGoQuickBtn"),
  comfortGoManualBtn: document.getElementById("comfortGoManualBtn"),
  comfortGoLessonsBtn: document.getElementById("comfortGoLessonsBtn"),
  quickPanel: document.getElementById("quickPanel"),
  manualFormPanel: document.getElementById("manualFormPanel"),
  lessonsPanel: document.getElementById("lessonsPanel"),
  dockQuickBtn: document.getElementById("dockQuickBtn"),
  dockManualBtn: document.getElementById("dockManualBtn"),
  dockLessonsBtn: document.getElementById("dockLessonsBtn"),
  dockSettingsBtn: document.getElementById("dockSettingsBtn"),
  openSettingsBtn: document.getElementById("openSettingsBtn"),
  quickMode40Btn: document.getElementById("quickMode40Btn"),
  quickMode45Btn: document.getElementById("quickMode45Btn"),
  weeklyMasterToggle: document.getElementById("weeklyMasterToggle"),
  quickScheduleList: document.getElementById("quickScheduleList"),
  applyQuickScheduleBtn: document.getElementById("applyQuickScheduleBtn"),
  clearQuickScheduleBtn: document.getElementById("clearQuickScheduleBtn"),
  quickScheduleMessage: document.getElementById("quickScheduleMessage"),
  weeklyGridView: document.getElementById("weeklyGridView"),
  settingsModal: document.getElementById("settingsModal"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  settingsForm: document.getElementById("settingsForm"),
  teacherNameInput: document.getElementById("teacherNameInput"),
  teacherPhotoInput: document.getElementById("teacherPhotoInput"),
  teacherPhotoPreview: document.getElementById("teacherPhotoPreview"),
  teacherPhotoPreviewFallback: document.getElementById("teacherPhotoPreviewFallback"),
  removeTeacherPhotoBtn: document.getElementById("removeTeacherPhotoBtn"),
  languageSelect: document.getElementById("languageSelect"),
  serverApiInput: document.getElementById("serverApiInput"),
  testServerBtn: document.getElementById("testServerBtn"),
  themeLightBtn: document.getElementById("themeLightBtn"),
  themeDarkBtn: document.getElementById("themeDarkBtn"),
  volumeRange: document.getElementById("volumeRange"),
  volumeValue: document.getElementById("volumeValue"),
  ringtoneFileInput: document.getElementById("ringtoneFileInput"),
  ringtonePreviewAudio: document.getElementById("ringtonePreviewAudio"),
  useCustomRingtoneToggle: document.getElementById("useCustomRingtoneToggle"),
  overrideSilentToggle: document.getElementById("overrideSilentToggle"),
  bellDurationRange: document.getElementById("bellDurationRange"),
  bellDurationValue: document.getElementById("bellDurationValue"),
  vibrationToggle: document.getElementById("vibrationToggle"),
  notificationsToggle: document.getElementById("notificationsToggle"),
  visualAlertToggle: document.getElementById("visualAlertToggle"),
  premiumFxToggle: document.getElementById("premiumFxToggle"),
  autoClearToggle: document.getElementById("autoClearToggle"),
  resetSettingsBtn: document.getElementById("resetSettingsBtn"),
  bellModal: document.getElementById("bellModal"),
  bellModalTitle: document.getElementById("bellModalTitle"),
  bellModalText: document.getElementById("bellModalText"),
  stopBellBtn: document.getElementById("stopBellBtn"),
  closeBellModalBtn: document.getElementById("closeBellModalBtn"),
  visualAlertLayer: document.getElementById("visualAlertLayer"),
  visualAlertEyebrow: document.getElementById("visualAlertEyebrow"),
  visualAlertTitle: document.getElementById("visualAlertTitle"),
  visualAlertText: document.getElementById("visualAlertText"),
  dismissVisualAlertBtn: document.getElementById("dismissVisualAlertBtn"),
  topToastLayer: document.getElementById("topToastLayer")
};

function bindIfExists(element, eventName, handler, options) {
  if (!element) return;
  element.addEventListener(eventName, handler, options);
}

function shouldSyncUsersToServer() {
  if (!DISABLE_SUBSCRIPTION_GATE) return true;
  // Obuna gate o'chirilgan rejimda backend sync faqat server manzili qo'lda saqlangan bo'lsa ishlaydi.
  return Boolean(readStoredSubscriptionApiBase());
}

function getDefaultAccessState() {
  return {
    active: false,
    lifetime: false,
    remainingMs: 0,
    planKey: "",
    codeUsed: "",
    activatedAt: "",
    updatedAt: ""
  };
}

function normalizeAccessState(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const lifetime = Boolean(source.lifetime);
  const remainingMs = lifetime ? 0 : Math.max(0, Math.floor(Number(source.remainingMs) || 0));
  const active = lifetime || remainingMs > 0;
  return {
    active,
    lifetime,
    remainingMs,
    planKey: String(source.planKey || "").trim(),
    codeUsed: String(source.codeUsed || "").trim(),
    activatedAt: typeof source.activatedAt === "string" ? source.activatedAt : "",
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : ""
  };
}

function loadAccessState() {
  try {
    const raw = localStorage.getItem(ACCESS_LICENSE_KEY);
    state.access = normalizeAccessState(raw ? JSON.parse(raw) : null);
  } catch (error) {
    state.access = getDefaultAccessState();
  }
  state.accessDirty = false;
  state.accessLastTickMs = 0;
  state.accessLastSaveMs = Date.now();
}

function saveAccessState(force) {
  const mustSave = Boolean(force);
  const now = Date.now();
  if (!mustSave) {
    if (!state.accessDirty) return;
    if (now - state.accessLastSaveMs < ACCESS_USAGE_SAVE_INTERVAL_MS) return;
  }

  const payload = {
    active: Boolean(state.access.active),
    lifetime: Boolean(state.access.lifetime),
    remainingMs: state.access.lifetime ? 0 : Math.max(0, Math.floor(Number(state.access.remainingMs) || 0)),
    planKey: String(state.access.planKey || "").trim(),
    codeUsed: String(state.access.codeUsed || "").trim(),
    activatedAt: state.access.activatedAt || new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString()
  };

  try {
    localStorage.setItem(ACCESS_LICENSE_KEY, JSON.stringify(payload));
    state.access = normalizeAccessState(payload);
    state.accessDirty = false;
    state.accessLastSaveMs = now;
  } catch (error) {}
}

function getAccessRuleByCode(value) {
  const code = String(value || "").trim();
  if (!/^\d{4}$/.test(code)) return null;
  return ACCESS_CODE_RULES[code] || null;
}

function hasActiveAccess() {
  return Boolean(state.access.lifetime || Number(state.access.remainingMs) > 0);
}

function activateAccessByCode(value) {
  const code = String(value || "").trim();
  const rule = getAccessRuleByCode(code);
  if (!rule) {
    return { ok: false, code: "", rule: null };
  }

  const nowIso = new Date().toISOString();
  state.access = normalizeAccessState({
    active: true,
    lifetime: Boolean(rule.lifetime),
    remainingMs: rule.lifetime ? 0 : Number(rule.durationMs) || 0,
    planKey: String(rule.key || "").trim(),
    codeUsed: code,
    activatedAt: nowIso,
    updatedAt: nowIso
  });
  state.accessDirty = true;
  state.accessLastTickMs = Date.now();
  saveAccessState(true);
  return { ok: true, code, rule };
}

function consumeAccessUsage(nowMs) {
  const now = Number(nowMs) || Date.now();
  if (!state.settings.hasOnboarded || !hasActiveAccess()) {
    state.accessLastTickMs = 0;
    return;
  }
  if (state.access.lifetime) {
    state.accessLastTickMs = now;
    return;
  }
  if (document.visibilityState !== "visible") {
    state.accessLastTickMs = now;
    saveAccessState(false);
    return;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.accessLastTickMs = now;
    saveAccessState(false);
    return;
  }
  if (!state.accessLastTickMs) {
    state.accessLastTickMs = now;
    return;
  }

  let deltaMs = now - state.accessLastTickMs;
  state.accessLastTickMs = now;
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
  deltaMs = Math.min(deltaMs, ACCESS_USAGE_TICK_CAP_MS);

  const previous = Math.max(0, Number(state.access.remainingMs) || 0);
  const next = Math.max(0, previous - deltaMs);
  if (next === previous) return;

  state.access.remainingMs = next;
  state.access.active = next > 0;
  state.accessDirty = true;

  if (next <= 0) {
    saveAccessState(true);
    handleAccessExpired();
    return;
  }

  saveAccessState(false);
}

function handleAccessExpired() {
  setAwaitingNameState();
  stopBell();
  hideVisualAlert();
  if (!ui.bellModal.classList.contains("hidden")) {
    hideBellModal();
  }
  openWelcomeModal();
  setWelcomeError(t("msg_code_expired"));
}

init();

function init() {
  loadSettings();
  loadAccessState();
  state.isLowPerformanceDevice = detectLowPerformanceDevice();
  applyAutoPerformanceMode();
  loadLessons();
  loadQuickPlanner();
  setupHorizontalPages();
  bindEvents();
  applyTheme();
  applyPremiumFx();
  applyLanguage();
  applySettingsToForm();
  populateWeekdaySelects();
  updateWeekdayFieldVisibility();
  updateTeacherProfile();
  renderQuickSchedule();
  syncQuickScheduleToToday({ save: false, render: false });
  updateLessonFormMode();
  updateClock();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  updateComfortStatus();
  checkLessons();
  setupReliability();
  startClientRegistrationHeartbeat();

  if (state.settings.hasOnboarded && hasActiveAccess()) {
    startSubscriptionGate();
  } else {
    setAwaitingNameState();
    maybeShowWelcomeModal();
  }

  if (shouldSyncUsersToServer()) {
    state.pendingRegisterTimerId = setInterval(() => {
      flushPendingClientRegistration();
    }, PENDING_CLIENT_REGISTER_RETRY_MS);
    setTimeout(() => {
      flushPendingClientRegistration();
    }, 900);
  }

  const clockIntervalMs = state.isLowPerformanceDevice ? 2000 : 1000;
  setInterval(updateClock, clockIntervalMs);
  startLessonCheckLoop();
  setInterval(() => {
    if (!state.settings.hasOnboarded || !hasActiveAccess()) return;
    if (state.subscription.active) return;
    verifySubscription(false);
  }, SUBSCRIPTION_INACTIVE_POLL_MS);
}

function startClientRegistrationHeartbeat() {
  if (!shouldSyncUsersToServer()) {
    if (state.clientHeartbeatTimerId) {
      clearInterval(state.clientHeartbeatTimerId);
      state.clientHeartbeatTimerId = null;
    }
    return;
  }

  if (state.clientHeartbeatTimerId) {
    clearInterval(state.clientHeartbeatTimerId);
  }

  state.clientHeartbeatTimerId = setInterval(() => {
    queueCurrentUserRegistration();
  }, CLIENT_REGISTER_HEARTBEAT_MS);

  setTimeout(() => {
    queueCurrentUserRegistration();
  }, 1200);
}

function bindEvents() {
  bindIfExists(ui.retrySubscriptionBtn, "click", () => {
    verifySubscription(true);
  });
  bindIfExists(ui.copySubscriptionIdBtn, "click", handleCopySubscriptionId);
  bindIfExists(ui.contactSubscriptionBtn, "click", openSubscriptionContact);
  bindIfExists(ui.subscriptionTestServerBtn, "click", handleSubscriptionModalServerConnect);
  bindIfExists(ui.applySubscriptionCodeBtn, "click", handleApplySubscriptionCode);
  bindIfExists(ui.subscriptionCodeInput, "keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    handleApplySubscriptionCode();
  });
  bindIfExists(ui.welcomeForm, "submit", handleWelcomeSubmit);
  bindIfExists(ui.form, "submit", handleAddLesson);
  if (ui.quickMode40Btn) {
    ui.quickMode40Btn.addEventListener("click", () => setQuickPlannerMode(40));
  }
  if (ui.quickMode45Btn) {
    ui.quickMode45Btn.addEventListener("click", () => setQuickPlannerMode(45));
  }
  if (ui.weeklyMasterToggle) {
    ui.weeklyMasterToggle.addEventListener("change", handleWeeklyMasterToggle);
  }
  if (ui.quickScheduleList) {
    ui.quickScheduleList.addEventListener("change", handleQuickScheduleListChange);
  }
  if (ui.applyQuickScheduleBtn) {
    ui.applyQuickScheduleBtn.addEventListener("click", handleQuickScheduleApplyClick);
  }
  if (ui.clearQuickScheduleBtn) {
    ui.clearQuickScheduleBtn.addEventListener("click", handleQuickScheduleClearClick);
  }
  if (ui.comfortGoQuickBtn) {
    ui.comfortGoQuickBtn.addEventListener("click", () => scrollToComfortSection(ui.quickPanel));
  }
  if (ui.comfortGoManualBtn) {
    ui.comfortGoManualBtn.addEventListener("click", () => scrollToComfortSection(ui.manualFormPanel));
  }
  if (ui.comfortGoLessonsBtn) {
    ui.comfortGoLessonsBtn.addEventListener("click", () => scrollToComfortSection(ui.lessonsPanel));
  }
  if (ui.dockQuickBtn) {
    ui.dockQuickBtn.addEventListener("click", () => {
      const homeSection = document.querySelector(".stats-panel.profile-panel");
      scrollToComfortSection(homeSection);
    });
  }
  if (ui.dockManualBtn) {
    ui.dockManualBtn.addEventListener("click", () => scrollToComfortSection(ui.quickPanel));
  }
  if (ui.dockLessonsBtn) {
    ui.dockLessonsBtn.addEventListener("click", () => scrollToComfortSection(ui.lessonsPanel));
  }
  if (ui.dockSettingsBtn) {
    ui.dockSettingsBtn.addEventListener("click", openSettingsModal);
  }
  bindIfExists(ui.cancelEditBtn, "click", cancelEditing);
  bindIfExists(ui.lessonList, "click", handleLessonAction);
  if (ui.quickAddLessonBtn) {
    ui.quickAddLessonBtn.addEventListener("click", handleQuickAddLesson);
  }
  bindIfExists(ui.clearEndedBtn, "click", clearEndedLessons);
  bindIfExists(ui.openSettingsBtn, "click", openSettingsModal);
  bindIfExists(ui.closeSettingsBtn, "click", closeSettingsModal);
  bindIfExists(ui.settingsModal, "click", handleSettingsBackdrop);
  bindIfExists(ui.settingsForm, "submit", saveSettingsFromForm);
  bindIfExists(ui.resetSettingsBtn, "click", resetSettingsToDefault);
  bindIfExists(ui.teacherPhotoInput, "change", handleTeacherPhotoPick);
  if (ui.ringtoneFileInput) {
    ui.ringtoneFileInput.addEventListener("change", handleRingtonePick);
  }
  bindIfExists(ui.removeTeacherPhotoBtn, "click", removeTeacherPhoto);
  bindIfExists(ui.languageSelect, "change", handleLanguagePreview);
  if (ui.testServerBtn) {
    ui.testServerBtn.addEventListener("click", handleTestServerConnection);
  }
  bindIfExists(ui.themeLightBtn, "click", () => setThemeChoice("light"));
  bindIfExists(ui.themeDarkBtn, "click", () => setThemeChoice("dark"));
  bindIfExists(ui.volumeRange, "input", updateRangeLabels);
  bindIfExists(ui.bellDurationRange, "input", updateRangeLabels);
  bindIfExists(ui.repeatWeeklyToggle, "change", handleRepeatWeeklyToggleChange);
  bindIfExists(ui.stopBellBtn, "click", handleStopBellAndClose);
  bindIfExists(ui.closeBellModalBtn, "click", hideBellModal);
  bindIfExists(ui.bellModal, "click", handleBellModalClick);
  bindIfExists(ui.dismissVisualAlertBtn, "click", dismissVisualAlert);
  bindIfExists(ui.visualAlertLayer, "click", handleVisualAlertLayerClick);

  // Mobil WebViewda audio ishlashi uchun bir marta gesture yetarli.
  window.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });
  window.addEventListener("pointerdown", requestNotificationPermission, { once: true });
  window.addEventListener("keydown", requestNotificationPermission, { once: true });
  document.addEventListener("visibilitychange", handleVisibilityChange);
  document.addEventListener("keydown", handleGlobalEscape);
  window.addEventListener("online", handleNetworkOnline);
  window.addEventListener("scroll", handleWindowAutoLiftOnGap, { passive: true });
  window.addEventListener("beforeunload", () => saveAccessState(true));
}

function handleAddLesson(event) {
  event.preventDefault();
  if (!ensureSubscriptionAccess()) return;

  const className = ui.className.value.trim();
  const startTime = normalizeTime(ui.startTime.value);
  const endTime = normalizeTime(ui.endTime.value);
  const room = String((ui.roomInput && ui.roomInput.value) || "").trim().slice(0, 24);
  const notes = String((ui.notesInput && ui.notesInput.value) || "").trim().slice(0, 120);
  const weekday = normalizeWeekday((ui.weekdaySelect && ui.weekdaySelect.value) || "");
  const repeatWeekly = Boolean(ui.repeatWeeklyToggle && ui.repeatWeeklyToggle.checked);

  if (!className || !startTime || !endTime) {
    setFormMessage(t("msg_fill_all"), true);
    return;
  }

  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    setFormMessage(t("msg_bad_time"), true);
    return;
  }

  if (state.editingLessonId) {
    const lesson = state.lessons.find((item) => item.id === state.editingLessonId);
    if (lesson) {
      lesson.className = className;
      lesson.startTime = startTime;
      lesson.endTime = endTime;
      lesson.room = room;
      lesson.notes = notes;
      lesson.weekday = weekday;
      lesson.repeatWeekly = repeatWeekly;
      lesson.lastStartRingDateKey = "";
      lesson.lastEndRingDateKey = "";
      if (!repeatWeekly) {
        lesson.hasStartRung = false;
        lesson.hasEndRung = false;
      }
      showTopToast("Dars yangilandi", buildLessonToastText(lesson), "success");
    }
    setFormMessage(t("msg_updated"), false, false);
    cancelEditing(false);
  } else {
    const createdLesson = {
      id: createId(),
      className,
      startTime,
      endTime,
      room,
      notes,
      weekday,
      repeatWeekly,
      dateKey: getDateKey(new Date()),
      hasStartRung: false,
      hasEndRung: false,
      lastStartRingDateKey: "",
      lastEndRingDateKey: "",
      expanded: false
    };
    state.lessons.push(createdLesson);
    showTopToast("Dars qo'shildi", buildLessonToastText(createdLesson), "success");
    setFormMessage(t("msg_saved"), false, false);
  }

  saveLessons();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  ui.form.reset();
  if (ui.repeatWeeklyToggle) ui.repeatWeeklyToggle.checked = true;
  if (ui.weekdaySelect) ui.weekdaySelect.value = String(new Date().getDay());
  updateWeekdayFieldVisibility();
  ui.className.focus();

  unlockAudio();
  checkLessons();
}

function handleQuickAddLesson() {
  if (!ensureSubscriptionAccess()) return;

  const className = String((ui.quickAddClassInput && ui.quickAddClassInput.value) || "").trim().slice(0, 30);
  const startTime = normalizeTime((ui.quickAddStartInput && ui.quickAddStartInput.value) || "");
  const endTime = normalizeTime((ui.quickAddEndInput && ui.quickAddEndInput.value) || "");
  const weekday = normalizeWeekday((ui.quickAddWeekdaySelect && ui.quickAddWeekdaySelect.value) || "");
  const room = String((ui.quickAddRoomInput && ui.quickAddRoomInput.value) || "").trim().slice(0, 24);
  const notes = String((ui.quickAddNotesInput && ui.quickAddNotesInput.value) || "").trim().slice(0, 120);

  if (!className || !startTime || !endTime) {
    setFormMessage(t("msg_fill_all"), true);
    return;
  }
  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    setFormMessage(t("msg_bad_time"), true);
    return;
  }

  state.lessons.push({
    id: createId(),
    className,
    startTime,
    endTime,
    room,
    notes,
    weekday,
    repeatWeekly: true,
    dateKey: getDateKey(new Date()),
    hasStartRung: false,
    hasEndRung: false,
    lastStartRingDateKey: "",
    lastEndRingDateKey: "",
    expanded: false
  });

  saveLessons();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  updateComfortStatus();
  checkLessons();
  unlockAudio();

  if (ui.quickAddClassInput) ui.quickAddClassInput.value = "";
  if (ui.quickAddStartInput) ui.quickAddStartInput.value = "";
  if (ui.quickAddEndInput) ui.quickAddEndInput.value = "";
  if (ui.quickAddRoomInput) ui.quickAddRoomInput.value = "";
  if (ui.quickAddNotesInput) ui.quickAddNotesInput.value = "";
  if (ui.quickAddWeekdaySelect) ui.quickAddWeekdaySelect.value = String(new Date().getDay());
  showTopToast("Tez dars qo'shildi", buildLessonToastText(state.lessons[state.lessons.length - 1] || {}), "success");
  setFormMessage("Tez qo'shish orqali dars darhol saqlandi.", false, false);
}

function handleWeeklyMasterToggle(event) {
  const isEnabled = Boolean(event && event.target && event.target.checked);
  state.settings.weeklyMasterEnabled = isEnabled;
  saveSettings();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  updateComfortStatus();
  if (isEnabled) {
    checkLessons();
  } else {
    stopBell();
  }
  showTopToast("Haftalik jadval", isEnabled ? "Bitta tugma bilan jadval yoqildi" : "Bitta tugma bilan jadval o'chirildi", "info");
}

function handleLessonAction(event) {
  if (!ensureSubscriptionAccess()) return;
  const expandButton = event.target.closest(".expand-btn");
  const editButton = event.target.closest(".edit-btn");
  const deleteButton = event.target.closest(".delete-btn");
  if (!expandButton && !editButton && !deleteButton) return;

  const sourceItem = event.target.closest(".lesson-item");
  if (!sourceItem) return;

  const lessonId = sourceItem.dataset.id;
  const lesson = state.lessons.find((item) => item.id === lessonId);
  if (!lesson) return;

  if (expandButton) {
    lesson.expanded = !lesson.expanded;
    renderLessons();
    return;
  }

  if (editButton) {
    if (lesson.quickSlotId) {
      setQuickScheduleMessage("Tez jadval darsi. Tahrirlash uchun pastdagi 40/45 bo'limidan sozlang.", true);
      return;
    }
    startEditing(lessonId);
    return;
  }

  if (lesson.quickSlotId) {
    const entry = state.quickPlanner.entries[lesson.quickSlotId] || { enabled: false, className: "" };
    state.quickPlanner.entries[lesson.quickSlotId] = {
      ...entry,
      enabled: false
    };
    saveQuickPlanner();
    renderQuickSchedule();
    syncQuickScheduleToToday();
    setQuickScheduleMessage("Tez jadvaldagi tanlov o'chirildi.", false);
    return;
  }

  state.lessons = state.lessons.filter((lesson) => lesson.id !== lessonId);
  if (state.editingLessonId === lessonId) {
    cancelEditing(false);
  }

  saveLessons();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  showTopToast("Dars o'chirildi", buildLessonToastText(lesson), "error");
  setFormMessage(t("msg_deleted"), false, false);
}

function clearEndedLessons() {
  if (!ensureSubscriptionAccess()) return;
  const now = new Date();
  const before = state.lessons.length;

  state.lessons = state.lessons.filter((lesson) => {
    if (lesson.repeatWeekly) return true;
    return getLessonStatus(lesson, now) !== "ended";
  });

  if (state.lessons.length === before) {
    setFormMessage(t("msg_no_ended"), false);
    return;
  }

  saveLessons();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  setFormMessage(t("msg_cleared"), false);
}

function startEditing(lessonId) {
  const lesson = state.lessons.find((item) => item.id === lessonId);
  if (!lesson) return;
  if (lesson.quickSlotId) {
    setQuickScheduleMessage("Tez jadval darsi. Tahrirlash uchun pastdagi 40/45 bo'limidan sozlang.", true);
    return;
  }

  state.editingLessonId = lesson.id;
  ui.className.value = lesson.className;
  ui.startTime.value = lesson.startTime;
  ui.endTime.value = lesson.endTime;
  if (ui.roomInput) {
    ui.roomInput.value = lesson.room || "";
  }
  if (ui.notesInput) {
    ui.notesInput.value = lesson.notes || "";
  }
  if (ui.weekdaySelect) {
    ui.weekdaySelect.value = String(getLessonWeekday(lesson));
  }
  if (ui.repeatWeeklyToggle) {
    ui.repeatWeeklyToggle.checked = Boolean(lesson.repeatWeekly);
  }
  updateWeekdayFieldVisibility();
  updateLessonFormMode();
  ui.className.focus();
}

function cancelEditing(clearMessage = true) {
  state.editingLessonId = null;
  updateLessonFormMode();
  ui.form.reset();
  if (ui.repeatWeeklyToggle) ui.repeatWeeklyToggle.checked = true;
  if (ui.weekdaySelect) ui.weekdaySelect.value = String(new Date().getDay());
  updateWeekdayFieldVisibility();
  if (clearMessage) {
    setFormMessage("", false);
  }
}

function updateLessonFormMode() {
  if (state.editingLessonId) {
    ui.submitLessonBtn.textContent = t("lesson_edit_save");
    ui.cancelEditBtn.classList.remove("hidden");
  } else {
    ui.submitLessonBtn.textContent = t("lesson_add");
    ui.cancelEditBtn.classList.add("hidden");
  }
}

function handleRepeatWeeklyToggleChange() {
  updateWeekdayFieldVisibility();
}

function updateWeekdayFieldVisibility() {
  const weekdayGroup = ui.weekdaySelect ? ui.weekdaySelect.closest(".input-group") : null;
  if (!weekdayGroup) return;
  const shouldShow = !ui.repeatWeeklyToggle || Boolean(ui.repeatWeeklyToggle.checked);
  weekdayGroup.classList.toggle("hidden", !shouldShow);
}

function checkLessons() {
  if (!hasActiveAccess()) {
    return;
  }
  if (!state.subscription.active) {
    return;
  }

  const now = new Date();
  const todayKey = getDateKey(now);
  if (state.quickPlanner.lastSyncedDateKey !== todayKey) {
    const quickChanged = syncQuickScheduleToToday({ save: false, render: false });
    if (quickChanged) {
      saveLessons();
    }
  }
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  let changed = false;
  const startAlerts = [];
  const endAlerts = [];

  for (const lesson of state.lessons) {
    const isWeekly = Boolean(lesson.repeatWeekly);

    if (isWeekly && !state.settings.weeklyMasterEnabled) {
      continue;
    }

    const scheduledToday = isLessonScheduledForDate(lesson, now);

    // Otgan kun darslari keyinroq chalinib ketmasligi uchun belgilab qo'yiladi.
    if (!isWeekly && lesson.dateKey < todayKey) {
      if (!lesson.hasStartRung || !lesson.hasEndRung) {
        lesson.hasStartRung = true;
        lesson.hasEndRung = true;
        changed = true;
      }
      continue;
    }

    if (!scheduledToday) {
      if (!isWeekly && lesson.dateKey !== todayKey) {
        continue;
      }
      continue;
    }

    const start = timeToMinutes(lesson.startTime);
    const end = timeToMinutes(lesson.endTime);
    const startGraceLimit = start + BELL_GRACE_MINUTES;
    const endGraceLimit = end + BELL_GRACE_MINUTES;
    const startRungToday = hasStartRungForDate(lesson, todayKey);
    const endRungToday = hasEndRungForDate(lesson, todayKey);

    // Dars boshlanishida qo'ng'iroq 1 marta chaladi.
    if (!startRungToday && nowMinutes >= start && nowMinutes <= startGraceLimit) {
      markStartRungForDate(lesson, todayKey);
      changed = true;
      startAlerts.push(lesson.className);
    } else if (!startRungToday && nowMinutes > startGraceLimit) {
      // Vaqti o'tib ketgan bo'lsa, keyinroq chalinmasin.
      markStartRungForDate(lesson, todayKey);
      changed = true;
    }

    // Dars tugaganda qo'ng'iroq 1 marta chaladi.
    if (!endRungToday && nowMinutes >= end && nowMinutes <= endGraceLimit) {
      markEndRungForDate(lesson, todayKey);
      changed = true;
      endAlerts.push(lesson.className);
    } else if (!endRungToday && nowMinutes > endGraceLimit) {
      // Vaqti o'tib ketgan bo'lsa, keyinroq chalinmasin.
      markEndRungForDate(lesson, todayKey);
      changed = true;
    }
  }

  if (state.settings.autoClearEnded) {
    const before = state.lessons.length;
    state.lessons = state.lessons.filter((lesson) => !shouldAutoClearLesson(lesson, now));
    if (state.lessons.length !== before) {
      changed = true;
    }
  }

  if (startAlerts.length > 0 || endAlerts.length > 0) {
    playBell();

    for (const className of endAlerts) {
      const title = t("break_title");
      const text = t("break_text", { className });
      enqueueBellAlert(title, text, "end");
      notifyLessonEvent(title, text);
      showTopToast(title, text, "break");
    }

    for (const className of startAlerts) {
      const title = className;
      const text = t("msg_lesson_started");
      enqueueBellAlert(title, text, "start");
      notifyLessonEvent(title, text);
      showTopToast(title, text, "start");
    }
  }

  if (changed) {
    saveLessons();
  }

  // UI ni har daqiqa yangilash (statuslar uchun).
  const minuteKey = `${todayKey}-${now.getHours()}-${now.getMinutes()}`;
  if (changed || minuteKey !== state.lastMinuteKey) {
    renderLessons();
    updateStats();
    updateComfortStatus(now);
    state.lastMinuteKey = minuteKey;
  }
}

function shouldAutoClearLesson(lesson, now) {
  if (lesson.repeatWeekly) return false;
  const todayKey = getDateKey(now);
  if (lesson.dateKey < todayKey) return true;
  if (lesson.dateKey > todayKey) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const endMinutes = timeToMinutes(lesson.endTime);
  return nowMinutes > endMinutes + 1;
}

function renderLessons() {
  const sorted = getSortedLessons();
  const todayKey = getDateKey(new Date());
  const now = new Date();
  const fragment = document.createDocumentFragment();

  ui.emptyState.hidden = sorted.length > 0;

  sorted.forEach((lesson, index) => {
    const item = ui.template.content.firstElementChild.cloneNode(true);
    item.dataset.id = lesson.id;
    item.style.animationDelay = `${Math.min(index * 0.04, 0.32)}s`;

    const classEl = item.querySelector(".lesson-class");
    const timeEl = item.querySelector(".lesson-time");
    const badgeEl = item.querySelector(".badge");
    const expandButton = item.querySelector(".expand-btn");
    const editButton = item.querySelector(".edit-btn");
    const deleteButton = item.querySelector(".delete-btn");
    const roomEl = item.querySelector(".lesson-room");
    const notesEl = item.querySelector(".lesson-notes");
    const extraEl = item.querySelector(".lesson-extra");

    classEl.textContent = lesson.className;

    const dayText = lesson.repeatWeekly
      ? getWeekdayLabel(getLessonWeekday(lesson), "short")
      : lesson.dateKey === todayKey
        ? t("today_label")
        : formatDateLabel(lesson.dateKey);
    timeEl.textContent = `${lesson.startTime} - ${lesson.endTime} | ${dayText}`;

    const status = getLessonStatus(lesson, now);
    badgeEl.textContent = getStatusLabel(status, lesson);
    badgeEl.classList.add(`badge-${status}`);

    if (lesson.quickSlotId) {
      item.classList.add("is-quick-lesson");
    }

    if (hasStartRungForDate(lesson, todayKey) || hasEndRungForDate(lesson, todayKey)) {
      item.classList.add("is-rung");
    }

    const roomText = lesson.room ? `Xona: ${lesson.room}` : "Xona: -";
    const notesText = lesson.notes ? `Izoh: ${lesson.notes}` : "Izoh: -";
    if (roomEl) roomEl.textContent = roomText;
    if (notesEl) notesEl.textContent = notesText;
    if (extraEl) extraEl.classList.toggle("hidden", !lesson.expanded);
    item.classList.toggle("is-expanded", Boolean(lesson.expanded));

    if (expandButton) {
      expandButton.textContent = lesson.expanded ? "Yashirish" : "Batafsil";
      expandButton.setAttribute("title", "Batafsil");
    }

    if (editButton) {
      editButton.setAttribute("title", lesson.quickSlotId ? "Tez jadvaldan tahrirlanadi" : t("lesson_edit_save"));
    }
    if (deleteButton) {
      deleteButton.setAttribute("title", lesson.quickSlotId ? "Tez jadvaldan o'chirish" : t("msg_deleted"));
    }

    fragment.appendChild(item);
  });
  ui.lessonList.replaceChildren(fragment);
}

function renderWeeklyGrid() {
  if (!ui.weeklyGridView) return;
  const fragment = document.createDocumentFragment();

  const order = [1, 2, 3, 4, 5, 6, 0];
  const buckets = new Map();
  order.forEach((day) => buckets.set(day, []));
  const now = new Date();
  const monday = new Date(now);
  const diffToMonday = (now.getDay() + 6) % 7;
  monday.setDate(now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  state.lessons.forEach((lesson) => {
    if (!lesson.repeatWeekly) {
      if (!isDateKey(lesson.dateKey)) return;
      const [year, month, day] = lesson.dateKey.split("-").map(Number);
      const lessonDate = new Date(year, month - 1, day);
      if (lessonDate < monday || lessonDate > sunday) return;
    }
    const day = getLessonWeekday(lesson);
    if (!buckets.has(day)) {
      buckets.set(day, []);
    }
    buckets.get(day).push(lesson);
  });

  order.forEach((day) => {
    const card = document.createElement("article");
    card.className = "week-day-card";

    const title = document.createElement("p");
    title.className = "week-day-title";
    title.textContent = getWeekdayLabel(day, "long");

    const list = document.createElement("div");
    list.className = "week-day-list";

    const lessons = (buckets.get(day) || []).sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (lessons.length === 0) {
      const empty = document.createElement("p");
      empty.className = "week-item-empty";
      empty.textContent = "Dars yo'q";
      list.appendChild(empty);
    } else {
      lessons.forEach((lesson) => {
        const row = document.createElement("div");
        row.className = "week-item";
        const titleEl = document.createElement("p");
        titleEl.className = "week-item-title";
        titleEl.textContent = lesson.className;
        const timeEl = document.createElement("p");
        timeEl.className = "week-item-time";
        timeEl.textContent = `${lesson.startTime} - ${lesson.endTime}`;
        const extraEl = document.createElement("p");
        extraEl.className = "week-item-extra";
        const roomPart = lesson.room ? `Xona: ${lesson.room}` : "Xona: -";
        const notesPart = lesson.notes ? ` | ${lesson.notes}` : "";
        extraEl.textContent = `${roomPart}${notesPart}`;
        row.append(titleEl, timeEl, extraEl);
        list.appendChild(row);
      });
    }

    card.append(title, list);
    fragment.appendChild(card);
  });
  ui.weeklyGridView.replaceChildren(fragment);
}

function getTodayScheduledLessons(now) {
  const current = now || new Date();
  return state.lessons.filter((lesson) => isLessonScheduledForDate(lesson, current));
}

function updateStats() {
  const now = new Date();
  const todayLessons = getTodayScheduledLessons(now);

  let upcoming = 0;
  let active = 0;
  let ended = 0;

  for (const lesson of todayLessons) {
    const status = getLessonStatus(lesson, now);
    if (status === "upcoming") upcoming += 1;
    if (status === "active") active += 1;
    if (status === "ended") ended += 1;
  }

  ui.statTotal.textContent = String(todayLessons.length);
  ui.statUpcoming.textContent = String(upcoming);
  ui.statActive.textContent = String(active);
  ui.statEnded.textContent = String(ended);
}

function loadLessons() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("ustoz_bell_lessons_v1");
    if (!raw) {
      state.lessons = [];
      return;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      state.lessons = [];
      return;
    }

    state.lessons = parsed.map(normalizeLesson).filter(isValidLesson);
  } catch (error) {
    state.lessons = [];
  }
}

function saveLessons() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lessons));
  } catch (error) {
    setFormMessage(t("msg_storage_error"), true);
  }
}

function getDefaultQuickPlanner() {
  return {
    mode: 40,
    entries: {},
    lastSyncedDateKey: ""
  };
}

function normalizeQuickMode(value) {
  return Number(value) === 45 ? 45 : 40;
}

function normalizeQuickPlanner(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const mode = normalizeQuickMode(source.mode);
  const entries = {};

  if (source.entries && typeof source.entries === "object") {
    Object.keys(source.entries).forEach((slotId) => {
      const item = source.entries[slotId];
      if (!item || typeof item !== "object") return;
      entries[String(slotId)] = {
        enabled: Boolean(item.enabled),
        className: String(item.className || "").trim().slice(0, 30)
      };
    });
  }

  return {
    mode,
    entries,
    lastSyncedDateKey: isDateKey(source.lastSyncedDateKey) ? source.lastSyncedDateKey : ""
  };
}

function loadQuickPlanner() {
  try {
    const raw = localStorage.getItem(QUICK_PLANNER_KEY);
    if (!raw) {
      state.quickPlanner = getDefaultQuickPlanner();
      return;
    }
    const parsed = JSON.parse(raw);
    state.quickPlanner = normalizeQuickPlanner(parsed);
  } catch (error) {
    state.quickPlanner = getDefaultQuickPlanner();
  }
}

function saveQuickPlanner() {
  try {
    localStorage.setItem(QUICK_PLANNER_KEY, JSON.stringify(state.quickPlanner));
  } catch (error) {}
}

function setQuickPlannerMode(mode) {
  const nextMode = normalizeQuickMode(mode);
  if (state.quickPlanner.mode === nextMode) return;
  state.quickPlanner.mode = nextMode;
  saveQuickPlanner();
  renderQuickSchedule();
  syncQuickScheduleToToday();
  checkLessons();
  setQuickScheduleMessage(
    nextMode === 40
      ? "40 minutlik jadval tanlandi (dars 40m, tanaffus 5m, 2-smena 12:30)."
      : "45 minutlik jadval tanlandi (dars 45m, tanaffus 5m, 2-smena 13:05).",
    false
  );
}

function getQuickShiftSlots(mode, shiftNumber, startMinutes, durationMinutes, limitMinutes, maxPeriods) {
  const shiftLabel = shiftNumber === 1 ? "1-smena" : "2-smena";
  const list = [];
  let cursor = startMinutes;
  let period = 1;

  while (period <= maxPeriods) {
    const end = cursor + durationMinutes;
    if (end > limitMinutes) {
      break;
    }

    list.push({
      id: `m${mode}-s${shiftNumber}-p${period}`,
      mode,
      shiftNumber,
      period,
      startTime: minutesToClock(cursor),
      endTime: minutesToClock(end),
      defaultClassName: `${shiftLabel} ${period}-soat`,
      title: `${shiftLabel} ${period}-soat`,
      timeLabel: `${minutesToClock(cursor)} - ${minutesToClock(end)}`
    });

    cursor = end + QUICK_BREAK_MINUTES;
    period += 1;
  }

  return list;
}

function getQuickScheduleSlots(mode) {
  const safeMode = normalizeQuickMode(mode);
  const duration = safeMode;
  const firstShiftStart = timeToMinutes(QUICK_FIRST_SHIFT_START);
  const secondShiftStart = timeToMinutes(QUICK_SECOND_SHIFT_START_BY_MODE[safeMode]);
  const secondShiftEnd = timeToMinutes(QUICK_SECOND_SHIFT_END);
  const firstShiftLimit = Math.max(firstShiftStart + duration, secondShiftStart - QUICK_BREAK_MINUTES);

  const firstShift = getQuickShiftSlots(
    safeMode,
    1,
    firstShiftStart,
    duration,
    firstShiftLimit,
    QUICK_MAX_FIRST_SHIFT_PERIODS
  );
  const secondShift = getQuickShiftSlots(
    safeMode,
    2,
    secondShiftStart,
    duration,
    secondShiftEnd,
    QUICK_MAX_SECOND_SHIFT_PERIODS
  );
  return [...firstShift, ...secondShift];
}

function renderQuickSchedule() {
  if (!ui.quickScheduleList) return;
  renderQuickModeButtons();

  const slots = getQuickScheduleSlots(state.quickPlanner.mode);
  ui.quickScheduleList.innerHTML = "";

  slots.forEach((slot) => {
    const entry = state.quickPlanner.entries[slot.id] || { enabled: false, className: "" };
    const card = document.createElement("article");
    card.className = `quick-slot${entry.enabled ? " is-enabled" : ""}`;
    card.dataset.slotId = slot.id;

    const top = document.createElement("div");
    top.className = "quick-slot-top";

    const toggleLabel = document.createElement("label");
    toggleLabel.className = "quick-switch";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "quick-slot-toggle";
    toggle.dataset.slotId = slot.id;
    toggle.checked = Boolean(entry.enabled);
    const slider = document.createElement("span");
    slider.className = "quick-switch-ui";
    toggleLabel.append(toggle, slider);

    const info = document.createElement("div");
    info.className = "quick-slot-info";
    const title = document.createElement("p");
    title.className = "quick-slot-title";
    title.textContent = slot.title;
    const time = document.createElement("p");
    time.className = "quick-slot-time";
    time.textContent = slot.timeLabel;
    info.append(title, time);

    top.append(toggleLabel, info);

    const classInput = document.createElement("input");
    classInput.type = "text";
    classInput.className = "quick-slot-class";
    classInput.dataset.slotId = slot.id;
    classInput.maxLength = 30;
    classInput.placeholder = "Sinf yoki fan (masalan: 7-A)";
    classInput.value = entry.className || "";

    card.append(top, classInput);
    ui.quickScheduleList.appendChild(card);
  });
}

function renderQuickModeButtons() {
  if (ui.quickMode40Btn) {
    ui.quickMode40Btn.classList.toggle("active", state.quickPlanner.mode === 40);
  }
  if (ui.quickMode45Btn) {
    ui.quickMode45Btn.classList.toggle("active", state.quickPlanner.mode === 45);
  }
}

function handleQuickScheduleListChange(event) {
  const toggle = event.target.closest(".quick-slot-toggle");
  if (toggle) {
    const slotId = String(toggle.dataset.slotId || "");
    if (!slotId) return;
    const entry = state.quickPlanner.entries[slotId] || { enabled: false, className: "" };
    state.quickPlanner.entries[slotId] = {
      ...entry,
      enabled: Boolean(toggle.checked)
    };
    saveQuickPlanner();
    renderQuickSchedule();
    syncQuickScheduleToToday();
    checkLessons();
    setQuickScheduleMessage(toggle.checked ? "Dars yoqildi va ro'yxatga qo'shildi." : "Dars o'chirildi.", false);
    return;
  }

  const classInput = event.target.closest(".quick-slot-class");
  if (!classInput) return;
  const slotId = String(classInput.dataset.slotId || "");
  if (!slotId) return;
  const entry = state.quickPlanner.entries[slotId] || { enabled: false, className: "" };
  state.quickPlanner.entries[slotId] = {
    ...entry,
    className: String(classInput.value || "").trim().slice(0, 30)
  };
  saveQuickPlanner();
  if (entry.enabled) {
    syncQuickScheduleToToday();
    checkLessons();
    setQuickScheduleMessage("Yoqilgan dars nomi yangilandi.", false);
  }
}

function handleQuickScheduleApplyClick() {
  const slots = getQuickScheduleSlots(state.quickPlanner.mode);
  const enabledCount = slots.filter((slot) => state.quickPlanner.entries[slot.id] && state.quickPlanner.entries[slot.id].enabled).length;
  if (enabledCount === 0) {
    setQuickScheduleMessage("Avval kamida bitta soatni yoqing.", true);
    return;
  }
  const changed = syncQuickScheduleToToday();
  if (changed) {
    checkLessons();
    setQuickScheduleMessage(`${enabledCount} ta yoqilgan soat darslar ro'yxatiga tushdi.`, false);
  } else {
    setQuickScheduleMessage("Yoqilgan soatlar allaqachon ro'yxatda bor.", false);
  }
}

function handleQuickScheduleClearClick() {
  const slots = getQuickScheduleSlots(state.quickPlanner.mode);
  let hadEnabled = false;
  slots.forEach((slot) => {
    const entry = state.quickPlanner.entries[slot.id];
    if (entry && entry.enabled) {
      hadEnabled = true;
      state.quickPlanner.entries[slot.id] = {
        ...entry,
        enabled: false
      };
    }
  });

  saveQuickPlanner();
  renderQuickSchedule();
  syncQuickScheduleToToday();
  setQuickScheduleMessage(hadEnabled ? "Tanlangan soatlar o'chirildi." : "Yoqilgan soat topilmadi.", false);
}

function syncQuickScheduleToToday(options) {
  const config = options && typeof options === "object" ? options : {};
  const shouldSave = config.save !== false;
  const shouldRender = config.render !== false;
  const todayKey = getDateKey(new Date());
  const todayWeekday = new Date().getDay();
  const slots = getQuickScheduleSlots(state.quickPlanner.mode);
  const enabledSlotIds = new Set();
  let changed = false;

  slots.forEach((slot) => {
    const entry = state.quickPlanner.entries[slot.id];
    if (!entry || !entry.enabled) return;

    enabledSlotIds.add(slot.id);
    const className = String(entry.className || "").trim() || slot.defaultClassName;
    const existing = state.lessons.find((lesson) => {
      if (lesson.quickSlotId !== slot.id) return false;
      if (lesson.repeatWeekly) {
        return getLessonWeekday(lesson) === todayWeekday;
      }
      return lesson.dateKey === todayKey;
    });

    if (!existing) {
      state.lessons.push({
        id: createId(),
        className,
        startTime: slot.startTime,
        endTime: slot.endTime,
        room: "",
        notes: "",
        weekday: todayWeekday,
        repeatWeekly: true,
        dateKey: todayKey,
        hasStartRung: false,
        hasEndRung: false,
        lastStartRingDateKey: "",
        lastEndRingDateKey: "",
        expanded: false,
        quickSlotId: slot.id,
        quickMode: state.quickPlanner.mode
      });
      changed = true;
      return;
    }

    if (
      existing.className !== className ||
      existing.startTime !== slot.startTime ||
      existing.endTime !== slot.endTime ||
      existing.quickMode !== state.quickPlanner.mode
    ) {
      existing.className = className;
      existing.startTime = slot.startTime;
      existing.endTime = slot.endTime;
      existing.repeatWeekly = true;
      existing.weekday = todayWeekday;
      existing.quickMode = state.quickPlanner.mode;
      existing.lastStartRingDateKey = "";
      existing.lastEndRingDateKey = "";
      existing.hasStartRung = false;
      existing.hasEndRung = false;
      changed = true;
    }
  });

  const beforeCount = state.lessons.length;
  state.lessons = state.lessons.filter((lesson) => {
    if (!lesson.quickSlotId) return true;
    const lessonSlotId = String(lesson.quickSlotId || "");
    if (lesson.repeatWeekly) {
      if (getLessonWeekday(lesson) !== todayWeekday) return true;
      return enabledSlotIds.has(lessonSlotId);
    }
    if (lesson.dateKey !== todayKey) return true;
    return enabledSlotIds.has(lessonSlotId);
  });
  if (state.lessons.length !== beforeCount) {
    changed = true;
  }

  state.quickPlanner.lastSyncedDateKey = todayKey;
  if (changed && shouldSave) {
    saveLessons();
  }
  if (changed && shouldRender) {
    renderLessons();
    renderWeeklyGrid();
    updateStats();
    updateComfortStatus();
  }
  return changed;
}

function setQuickScheduleMessage(message, isError) {
  if (!ui.quickScheduleMessage) return;
  const safeMessage = String(message || "").trim();
  ui.quickScheduleMessage.textContent = safeMessage;
  ui.quickScheduleMessage.classList.toggle("is-error", Boolean(isError));
  if (safeMessage) {
    showTopToast("Tez jadval", safeMessage, isError ? "error" : "success", {
      groupKey: "quick-schedule",
      replaceGroup: true
    });
  }
}

function scrollToComfortSection(sectionEl) {
  if (!sectionEl) return;

  const pager = state.appPager;
  if (pager && Array.isArray(state.appPages) && state.appPages.length) {
    let targetPage = sectionEl.closest(".app-page");

    if (!targetPage) {
      if (sectionEl === ui.quickPanel || sectionEl === ui.manualFormPanel) {
        targetPage = state.appPages[1] || null;
      } else if (sectionEl === ui.lessonsPanel || sectionEl.id === "weeklyViewPanel") {
        targetPage = state.appPages[2] || null;
      } else {
        targetPage = state.appPages[0] || null;
      }
    }

    if (targetPage) {
      const left = Math.max(0, targetPage.offsetLeft - pager.offsetLeft);
      const pageIndex = state.appPages.indexOf(targetPage);
      pager.scrollTo({
        left,
        behavior: "smooth"
      });
      setTimeout(() => {
        maybeLiftSparsePageToTop(pageIndex);
      }, 140);
      return;
    }
  }

  if (typeof sectionEl.scrollIntoView !== "function") return;
  sectionEl.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function getWindowScrollTop() {
  return Math.max(0, window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0);
}

function getPageContentBottomInDocument(pageEl) {
  if (!pageEl) return 0;
  const scrollTop = getWindowScrollTop();
  const candidates = Array.from(pageEl.children || []).filter((node) => {
    if (!(node instanceof HTMLElement)) return false;
    if (node.classList.contains("hidden")) return false;
    return node.offsetHeight > 0;
  });
  if (candidates.length === 0) {
    const rect = pageEl.getBoundingClientRect();
    return rect.bottom + scrollTop;
  }
  return Math.max(
    ...candidates.map((node) => {
      const rect = node.getBoundingClientRect();
      return rect.bottom + scrollTop;
    })
  );
}

function shouldAutoLiftPageIndex(pageIndex) {
  return pageIndex === 0 || pageIndex === 2 || pageIndex === 3;
}

function maybeLiftSparsePageToTop(pageIndex) {
  const normalizedPage = Number(pageIndex);
  if (!shouldAutoLiftPageIndex(normalizedPage)) return;
  const currentScrollTop = getWindowScrollTop();
  if (currentScrollTop < 180) return;
  const pageEl = state.appPages[normalizedPage] || null;
  const contentBottom = getPageContentBottomInDocument(pageEl);
  const viewportBottom = currentScrollTop + window.innerHeight;
  const gapSize = viewportBottom - contentBottom;
  if (gapSize < 140) return;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getCurrentPagerPageIndex() {
  const pager = state.appPager;
  if (!pager || !Array.isArray(state.appPages) || state.appPages.length === 0) return -1;
  const width = Math.max(1, pager.clientWidth || 1);
  const raw = Math.round(pager.scrollLeft / width);
  return Math.max(0, Math.min(state.appPages.length - 1, raw));
}

function handlePagerScrollSnap() {
  if (state.pagerSnapTimerId) {
    clearTimeout(state.pagerSnapTimerId);
  }
  state.pagerSnapTimerId = setTimeout(() => {
    const pageIndex = getCurrentPagerPageIndex();
    maybeLiftSparsePageToTop(pageIndex);
  }, 120);
}

function handleWindowAutoLiftOnGap() {
  if (state.autoLiftTimerId) {
    clearTimeout(state.autoLiftTimerId);
  }
  state.autoLiftTimerId = setTimeout(() => {
    const pageIndex = getCurrentPagerPageIndex();
    maybeLiftSparsePageToTop(pageIndex);
  }, 90);
}

function setupHorizontalPages() {
  const appRoot = document.querySelector("main.app");
  if (!appRoot) return;
  if (appRoot.dataset.pagerReady === "1") return;

  const header = appRoot.querySelector(".header.topbar");
  const statsPanel = appRoot.querySelector(".stats-panel.profile-panel");
  const quickPanel = document.getElementById("quickPanel");
  const manualPanel = document.getElementById("manualFormPanel");
  const lessonsPanel = document.getElementById("lessonsPanel");
  const weeklyPanel = document.getElementById("weeklyViewPanel");
  const settingsModal = ui.settingsModal;
  const settingsCard = settingsModal ? settingsModal.querySelector(".settings-card") : null;

  if (!header || !statsPanel || !quickPanel || !manualPanel || !lessonsPanel || !weeklyPanel) {
    return;
  }

  const pager = document.createElement("section");
  pager.className = "app-pager";
  pager.id = "appPager";
  pager.setAttribute("aria-label", "Asosiy bo'limlar");

  const page1 = document.createElement("section");
  page1.className = "app-page app-page-1";
  page1.append(header, statsPanel);

  const page2 = document.createElement("section");
  page2.className = "app-page app-page-2";
  page2.append(quickPanel, manualPanel);

  const page3 = document.createElement("section");
  page3.className = "app-page app-page-3";
  page3.append(lessonsPanel, weeklyPanel);

  const pages = [page1, page2, page3];
  if (settingsCard) {
    const page4 = document.createElement("section");
    page4.className = "app-page app-page-4";
    settingsCard.classList.add("settings-page-card");
    page4.append(settingsCard);
    pages.push(page4);
    state.settingsPageMode = true;
    if (settingsModal) {
      settingsModal.classList.add("hidden");
      settingsModal.setAttribute("aria-hidden", "true");
    }
  } else {
    state.settingsPageMode = false;
  }

  pager.append(...pages);

  while (appRoot.firstChild) {
    appRoot.removeChild(appRoot.firstChild);
  }
  appRoot.appendChild(pager);
  appRoot.dataset.pagerReady = "1";
  state.appPager = pager;
  state.appPages = pages;
  pager.addEventListener("scroll", handlePagerScrollSnap, { passive: true });
}

function normalizeLesson(raw) {
  const lesson = raw || {};
  const oldHasRung = Boolean(lesson.hasRung);
  const normalizedWeekday = normalizeWeekday(
    lesson.weekday !== undefined && lesson.weekday !== null ? lesson.weekday : new Date().getDay()
  );
  const normalized = {
    id: String(lesson.id || createId()),
    className: String(lesson.className || "").trim(),
    startTime: normalizeTime(lesson.startTime),
    endTime: normalizeTime(lesson.endTime),
    room: String(lesson.room || "").trim().slice(0, 24),
    notes: String(lesson.notes || "").trim().slice(0, 120),
    weekday: normalizedWeekday,
    repeatWeekly: Boolean(lesson.repeatWeekly),
    dateKey: isDateKey(lesson.dateKey) ? lesson.dateKey : getDateKey(new Date()),
    hasStartRung: lesson.hasStartRung === undefined ? oldHasRung : Boolean(lesson.hasStartRung),
    hasEndRung: lesson.hasEndRung === undefined ? oldHasRung : Boolean(lesson.hasEndRung),
    lastStartRingDateKey: isDateKey(lesson.lastStartRingDateKey) ? lesson.lastStartRingDateKey : "",
    lastEndRingDateKey: isDateKey(lesson.lastEndRingDateKey) ? lesson.lastEndRingDateKey : "",
    expanded: Boolean(lesson.expanded),
    quickSlotId: typeof lesson.quickSlotId === "string" ? lesson.quickSlotId : "",
    quickMode: lesson.quickMode === 45 || lesson.quickMode === 40 ? Number(lesson.quickMode) : null
  };

  return enforceQuickScheduleTimes(normalized);
}

function enforceQuickScheduleTimes(lesson) {
  const slotId = String(lesson.quickSlotId || "").trim();
  if (slotId) {
    const slot = findQuickSlotById(slotId);
    if (slot) {
      return {
        ...lesson,
        startTime: slot.startTime,
        endTime: slot.endTime,
        quickMode: slot.mode
      };
    }
  }

  // Legacy tuzatish: eski buildlarda 2-smena 1-soat 13:00 bo'lib qolgan bo'lishi mumkin.
  const normalizedClass = String(lesson.className || "").trim().toLowerCase();
  if (normalizedClass === "2-smena 1-soat" && lesson.startTime === "13:00") {
    const duration = timeToMinutes(lesson.endTime) - timeToMinutes(lesson.startTime);
    if (duration === 40) {
      return {
        ...lesson,
        startTime: "12:30",
        endTime: "13:10"
      };
    }
    if (duration === 45) {
      return {
        ...lesson,
        startTime: "13:05",
        endTime: "13:50"
      };
    }
  }

  return lesson;
}

function findQuickSlotById(slotId) {
  const match = String(slotId || "").match(/^m(40|45)-s([12])-p(\d+)$/);
  if (!match) return null;
  const mode = Number(match[1]) === 45 ? 45 : 40;
  const slots = getQuickScheduleSlots(mode);
  return slots.find((slot) => slot.id === slotId) || null;
}

function isValidLesson(lesson) {
  if (!lesson.className || !lesson.startTime || !lesson.endTime) return false;
  return timeToMinutes(lesson.startTime) < timeToMinutes(lesson.endTime);
}

function getSortedLessons() {
  return [...state.lessons].sort((a, b) => {
    const rawDayA = getLessonWeekday(a);
    const rawDayB = getLessonWeekday(b);
    const dayA = rawDayA === 0 ? 7 : rawDayA;
    const dayB = rawDayB === 0 ? 7 : rawDayB;
    if (dayA !== dayB) return dayA - dayB;
    if (a.repeatWeekly !== b.repeatWeekly) return a.repeatWeekly ? -1 : 1;
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    if (a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);
    return a.className.localeCompare(b.className);
  });
}

function getLessonStatus(lesson, now) {
  const current = now || new Date();
  const todayKey = getDateKey(current);

  if (lesson.repeatWeekly) {
    if (!state.settings.weeklyMasterEnabled) return "upcoming";
    const lessonDay = getLessonWeekday(lesson);
    const todayDay = current.getDay();
    if (lessonDay > todayDay) return "upcoming";
    if (lessonDay < todayDay) return "ended";
    const nowMinutes = current.getHours() * 60 + current.getMinutes();
    const start = timeToMinutes(lesson.startTime);
    const end = timeToMinutes(lesson.endTime);
    if (nowMinutes < start) return "upcoming";
    if (nowMinutes >= start && nowMinutes < end) return "active";
    return "ended";
  }

  if (lesson.dateKey < todayKey) return "ended";
  if (lesson.dateKey > todayKey) return "upcoming";

  const nowMinutes = current.getHours() * 60 + current.getMinutes();
  const start = timeToMinutes(lesson.startTime);
  const end = timeToMinutes(lesson.endTime);

  if (nowMinutes < start) return "upcoming";
  if (nowMinutes >= start && nowMinutes < end) return "active";
  return "ended";
}

function getStatusLabel(status, lesson) {
  if (status === "upcoming") return t("status_upcoming");
  if (status === "active") return t("status_active");
  const todayKey = getDateKey(new Date());
  return hasEndRungForDate(lesson, todayKey) ? t("status_ended_rung") : t("status_ended");
}

function updateClock() {
  const now = new Date();
  consumeAccessUsage(now.getTime());

  ui.liveClock.textContent = formatClockTime(now, true);
  ui.todayDate.textContent = formatLongDateUz(now);

  updateComfortStatus(now);
}

function setFormMessage(message, isError, emitToast = true) {
  const safeMessage = String(message || "").trim();
  ui.formMessage.textContent = safeMessage;
  ui.formMessage.classList.toggle("is-error", Boolean(isError));
  if (safeMessage && emitToast) {
    showTopToast(isError ? "Xatolik" : "Ma'lumot", safeMessage, isError ? "error" : "info");
  }
}

function showTopToast(title, text, tone, options) {
  if (!ui.topToastLayer) return;
  const safeTitle = String(title || "").trim();
  const safeText = String(text || "").trim();
  if (!safeTitle && !safeText) return;

  const normalizedOptions = normalizeToastOptions(options);
  const now = Date.now();
  const normalizedTone = normalizeToastTone(tone);
  const dedupeKey = `${normalizedTone}|${safeTitle}|${safeText}|${normalizedOptions.groupKey}`;
  if (state.lastToastKey === dedupeKey && now - state.lastToastAt < 1200) {
    return;
  }
  state.lastToastKey = dedupeKey;
  state.lastToastAt = now;

  if (normalizedOptions.replaceGroup && normalizedOptions.groupKey) {
    state.toastQueue = state.toastQueue.filter((item) => item.groupKey !== normalizedOptions.groupKey);
    state.activeToasts
      .filter((item) => item.groupKey === normalizedOptions.groupKey)
      .slice()
      .forEach((item) => dismissTopToast(item.el, true));
  }

  state.toastQueue.push({
    id: ++state.toastSeq,
    title: safeTitle || "Xabar",
    text: safeText,
    tone: normalizedTone,
    groupKey: normalizedOptions.groupKey
  });
  showNextTopToast();
}

function normalizeToastOptions(options) {
  const raw = options && typeof options === "object" ? options : {};
  const groupKey = String(raw.groupKey || "").trim().toLowerCase();
  return {
    groupKey,
    replaceGroup: Boolean(groupKey && raw.replaceGroup)
  };
}

function showNextTopToast() {
  if (!ui.topToastLayer || state.toastQueue.length === 0) {
    return;
  }

  while (state.toastQueue.length > 0 && state.activeToasts.length < MAX_ACTIVE_TOP_TOASTS) {
    const next = state.toastQueue.pop();
    if (!next) break;

    const toastEl = document.createElement("article");
    toastEl.className = `top-toast top-toast-${next.tone}`;
    toastEl.setAttribute("role", "status");
    toastEl.dataset.toastId = String(next.id);
    toastEl.addEventListener("click", () => dismissTopToast(toastEl));

    const avatarEl = document.createElement("span");
    avatarEl.className = "top-toast-avatar";
    avatarEl.textContent = "UV";
    toastEl.appendChild(avatarEl);

    const contentEl = document.createElement("div");
    contentEl.className = "top-toast-content";
    const appEl = document.createElement("p");
    appEl.className = "top-toast-app";
    appEl.textContent = "Ustoz Vaqti";
    const titleEl = document.createElement("p");
    titleEl.className = "top-toast-title";
    titleEl.textContent = next.title;
    const textEl = document.createElement("p");
    textEl.className = "top-toast-text";
    textEl.textContent = next.text;
    contentEl.append(appEl, titleEl, textEl);
    toastEl.appendChild(contentEl);

    const toastEntry = {
      id: next.id,
      el: toastEl,
      timerId: null,
      groupKey: next.groupKey || ""
    };
    state.activeToasts.unshift(toastEntry);
    ui.topToastLayer.prepend(toastEl);
    reflowTopToastStack();

    requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });

    toastEntry.timerId = setTimeout(() => {
      dismissTopToast(toastEl);
    }, TOP_TOAST_DURATION_MS);
  }
}

function reflowTopToastStack() {
  state.activeToasts.forEach((entry, index) => {
    if (!entry || !entry.el) return;
    entry.el.style.setProperty("--toast-index", String(index));
  });
}

function dismissTopToast(toastEl, immediate = false) {
  const target = toastEl || (state.activeToasts[0] && state.activeToasts[0].el);
  if (!target) return;
  const activeIndex = state.activeToasts.findIndex((entry) => entry.el === target);
  if (activeIndex === -1) {
    target.remove();
    return;
  }

  const activeToast = state.activeToasts[activeIndex];
  if (activeToast && activeToast.timerId) {
    clearTimeout(activeToast.timerId);
    activeToast.timerId = null;
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    target.remove();
    state.activeToasts = state.activeToasts.filter((entry) => entry.el !== target);
    reflowTopToastStack();
    showNextTopToast();
  };

  if (immediate) {
    cleanup();
    return;
  }

  target.classList.remove("is-visible");
  target.classList.add("is-hiding");
  target.addEventListener("animationend", cleanup, { once: true });
  setTimeout(cleanup, 380);
}

function normalizeToastTone(value) {
  const tone = String(value || "").trim().toLowerCase();
  if (tone === "error" || tone === "start" || tone === "break" || tone === "success" || tone === "info") {
    return tone;
  }
  return "info";
}

function buildLessonToastText(lessonLike) {
  if (!lessonLike || typeof lessonLike !== "object") {
    return "Dars ma'lumoti yangilandi";
  }

  const className = String(lessonLike.className || "").trim() || "Noma'lum sinf";
  const startTime = normalizeTime(String(lessonLike.startTime || ""));
  const endTime = normalizeTime(String(lessonLike.endTime || ""));
  const timeLabel = startTime && endTime ? `${startTime} - ${endTime}` : "";
  const details = [];

  if (timeLabel) {
    details.push(timeLabel);
  }
  if (lessonLike.repeatWeekly) {
    details.push(getWeekdayLabel(getLessonWeekday(lessonLike), "short"));
  } else if (isDateKey(lessonLike.dateKey)) {
    details.push(formatDateLabel(lessonLike.dateKey));
  }

  const room = String(lessonLike.room || "").trim();
  if (room) {
    details.push(`Xona: ${room}`);
  }

  return `${className}${details.length ? ` (${details.join(" • ")})` : ""}`;
}

function summarizeSettingsChanges(previousSettings, nextSettings) {
  if (!previousSettings || !nextSettings) {
    return "Sozlamalar yangilandi";
  }

  const changes = [];
  if (normalizeTheme(previousSettings.theme) !== normalizeTheme(nextSettings.theme)) {
    changes.push(`Mavzu: ${normalizeTheme(nextSettings.theme) === "light" ? "Yorug'" : "Qorong'i"}`);
  }
  if (Number(previousSettings.volume) !== Number(nextSettings.volume)) {
    changes.push(`Ovoz: ${Number(nextSettings.volume)}%`);
  }
  if (Number(previousSettings.bellDuration) !== Number(nextSettings.bellDuration)) {
    changes.push(`Davomiylik: ${Number(nextSettings.bellDuration)}s`);
  }
  if (Boolean(previousSettings.weeklyMasterEnabled) !== Boolean(nextSettings.weeklyMasterEnabled)) {
    changes.push(`Haftalik rejim: ${nextSettings.weeklyMasterEnabled ? "Yoqildi" : "O'chirildi"}`);
  }
  if (Boolean(previousSettings.notifications) !== Boolean(nextSettings.notifications)) {
    changes.push(`Bildirishnoma: ${nextSettings.notifications ? "Yoqildi" : "O'chirildi"}`);
  }
  if (Boolean(previousSettings.visualAlert) !== Boolean(nextSettings.visualAlert)) {
    changes.push(`Vizual ogohlantirish: ${nextSettings.visualAlert ? "Yoqildi" : "O'chirildi"}`);
  }
  if (String(previousSettings.teacherName || "") !== String(nextSettings.teacherName || "")) {
    changes.push(`Ism: ${nextSettings.teacherName}`);
  }

  if (changes.length === 0) {
    return "Asosiy sozlamalar saqlandi";
  }
  return changes.slice(0, 3).join(" | ");
}

function updateComfortStatus(nowInput) {
  if (!ui.comfortStatusTitle || !ui.comfortStatusText || !ui.comfortStatusCountdown) return;

  const now = nowInput instanceof Date ? nowInput : new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayLessons = getTodayScheduledLessons(now).sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (todayLessons.length === 0) {
    ui.comfortStatusTitle.textContent = t("comfort_idle_title");
    ui.comfortStatusText.textContent = t("comfort_idle_text");
    ui.comfortStatusCountdown.textContent = t("comfort_countdown_none");
    return;
  }

  const activeLesson = todayLessons.find((lesson) => {
    const start = timeToMinutes(lesson.startTime);
    const end = timeToMinutes(lesson.endTime);
    return nowMinutes >= start && nowMinutes < end;
  });

  if (activeLesson) {
    const endDate = buildTodayTimeDate(now, activeLesson.endTime);
    const leftMs = Math.max(0, endDate.getTime() - now.getTime());
    ui.comfortStatusTitle.textContent = `${t("comfort_active_prefix")}: ${activeLesson.className}`;
    ui.comfortStatusText.textContent = `${activeLesson.startTime} - ${activeLesson.endTime}`;
    ui.comfortStatusCountdown.textContent = `${t("comfort_countdown_end")}: ${formatComfortCountdown(leftMs)}`;
    return;
  }

  const nextLesson = todayLessons.find((lesson) => timeToMinutes(lesson.startTime) > nowMinutes);
  if (nextLesson) {
    const startDate = buildTodayTimeDate(now, nextLesson.startTime);
    const leftMs = Math.max(0, startDate.getTime() - now.getTime());
    ui.comfortStatusTitle.textContent = `${t("comfort_next_prefix")}: ${nextLesson.className}`;
    ui.comfortStatusText.textContent = `${nextLesson.startTime} - ${nextLesson.endTime}`;
    ui.comfortStatusCountdown.textContent = `${t("comfort_countdown_start")}: ${formatComfortCountdown(leftMs)}`;
    return;
  }

  ui.comfortStatusTitle.textContent = t("comfort_day_done_title");
  ui.comfortStatusText.textContent = t("comfort_day_done_text");
  ui.comfortStatusCountdown.textContent = t("comfort_countdown_none");
}

function buildTodayTimeDate(now, time) {
  const date = new Date(now);
  const [h, m] = String(time || "00:00")
    .split(":")
    .map((value) => Number(value) || 0);
  date.setHours(h, m, 0, 0);
  return date;
}

function formatComfortCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    ui.soundHint.textContent = t("msg_audio_not_supported");
    return null;
  }

  if (!state.audioContext) {
    state.audioContext = new AudioContextClass();
  }

  const ctx = state.audioContext;

  if (ctx.state === "suspended") {
    ctx
      .resume()
      .then(() => ui.soundHint.classList.add("hidden"))
      .catch(() => {});
  } else if (ctx.state === "running") {
    ui.soundHint.classList.add("hidden");
  }

  return ctx;
}

function playBell() {
  stopBell();

  const duration = clamp(Number(state.settings.bellDuration) || BELL_DURATION_SECONDS, 5, 60);
  const volume = clamp((Number(state.settings.volume) || 100) / 100, 0, 1);
  const ringtoneData = String(state.settings.ringtoneData || "");
  const shouldUseCustom = Boolean(state.settings.useCustomRingtone && ringtoneData);

  if (shouldUseCustom) {
    try {
      const audio = new Audio(ringtoneData);
      audio.volume = volume;
      audio.preload = "auto";
      audio.currentTime = 0;
      state.activeBellAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          state.activeBellAudio = null;
          playSynthBell(duration, volume);
        });
      }
      state.activeBellTimeoutId = setTimeout(() => {
        if (!state.activeBellAudio) return;
        try {
          state.activeBellAudio.pause();
          state.activeBellAudio.currentTime = 0;
        } catch (error) {}
        state.activeBellAudio = null;
        state.activeBellTimeoutId = null;
      }, Math.ceil(duration * 1000));

      if (state.settings.vibration && "vibrate" in navigator) {
        const vibrationPattern = [];
        const cycles = Math.ceil(duration / 0.6);
        for (let i = 0; i < cycles; i += 1) {
          vibrationPattern.push(190, 80, 120, 80);
        }
        navigator.vibrate(vibrationPattern);
      }
      return;
    } catch (error) {
      state.activeBellAudio = null;
    }
  }

  playSynthBell(duration, volume);
}

function playSynthBell(duration, volume) {
  const ctx = unlockAudio();
  if (!ctx || ctx.state !== "running") {
    ui.soundHint.classList.remove("hidden");
    return false;
  }

  const startAt = ctx.currentTime;
  const endAt = startAt + duration;
  const limiter = createOutputLimiter(ctx, startAt, endAt + 0.8);
  const gate = ctx.createGain();
  gate.gain.setValueAtTime(volume, startAt);
  gate.connect(limiter);
  state.activeBellNode = gate;
  synthSchoolBell(ctx, gate, startAt, endAt);

  state.activeBellTimeoutId = setTimeout(() => {
    if (!state.activeBellNode) return;
    try {
      state.activeBellNode.disconnect();
    } catch (error) {}
    state.activeBellNode = null;
    state.activeBellTimeoutId = null;
  }, Math.ceil((duration + 1) * 1000));

  if (state.settings.vibration && "vibrate" in navigator) {
    const vibrationPattern = [];
    const cycles = Math.ceil(duration / 0.6);
    for (let i = 0; i < cycles; i += 1) {
      vibrationPattern.push(190, 80, 120, 80);
    }
    navigator.vibrate(vibrationPattern);
  }
  return true;
}

function stopBell() {
  if (state.activeBellTimeoutId) {
    clearTimeout(state.activeBellTimeoutId);
    state.activeBellTimeoutId = null;
  }

  if ("vibrate" in navigator) {
    navigator.vibrate(0);
  }

  if (state.activeBellAudio) {
    try {
      state.activeBellAudio.pause();
      state.activeBellAudio.currentTime = 0;
    } catch (error) {}
    state.activeBellAudio = null;
  }

  if (state.activeBellNode) {
    try {
      const ctx = state.audioContext;
      const now = ctx ? ctx.currentTime : 0;
      state.activeBellNode.gain.cancelScheduledValues(now);
      state.activeBellNode.gain.setTargetAtTime(0.0001, now, 0.02);
      setTimeout(() => {
        if (!state.activeBellNode) return;
        try {
          state.activeBellNode.disconnect();
        } catch (error) {}
        state.activeBellNode = null;
      }, BELL_FADE_OUT_MS);
    } catch (error) {
      try {
        state.activeBellNode.disconnect();
      } catch (disconnectError) {}
      state.activeBellNode = null;
    }
  }
}

function enqueueBellAlert(title, text, type) {
  state.bellAlertQueue.push({
    title,
    text,
    type: type === "end" ? "end" : "start"
  });
  if (!state.isBellModalOpen) {
    showNextBellAlert();
  }
}

function showNextBellAlert() {
  const next = state.bellAlertQueue.shift();
  if (!next) {
    state.isBellModalOpen = false;
    return;
  }

  state.isBellModalOpen = true;
  ui.bellModalTitle.textContent = next.title;
  ui.bellModalText.textContent = next.text;
  ui.bellModal.classList.remove("hidden");
  ui.bellModal.setAttribute("aria-hidden", "false");
  triggerVisualAlert(next);
}

function hideBellModal() {
  ui.bellModal.classList.add("hidden");
  ui.bellModal.setAttribute("aria-hidden", "true");
  hideVisualAlert();
  state.isBellModalOpen = false;
  showNextBellAlert();
}

function handleStopBellAndClose() {
  stopBell();
  hideBellModal();
}

function handleBellModalClick(event) {
  const closeTarget = event.target.closest("[data-close-modal='true']");
  if (closeTarget) {
    hideBellModal();
  }
}

function triggerVisualAlert(alertData) {
  if (!state.settings.visualAlert) return;
  if (!ui.visualAlertLayer) return;

  clearTimeout(state.activeVisualAlertTimeoutId);

  const type = alertData && alertData.type === "end" ? "end" : "start";
  const title = alertData && alertData.title ? alertData.title : t("bell_label");
  const text = alertData && alertData.text ? alertData.text : t("msg_lesson_started");
  const eyebrow = type === "end" ? t("break_title") : t("bell_label");

  ui.visualAlertEyebrow.textContent = eyebrow;
  ui.visualAlertTitle.textContent = title;
  ui.visualAlertText.textContent = text;
  ui.visualAlertLayer.classList.remove("hidden");
  ui.visualAlertLayer.classList.add("is-active");
  ui.visualAlertLayer.setAttribute("aria-hidden", "false");
  state.isVisualAlertVisible = true;

  const durationMs = clamp(Number(state.settings.bellDuration) || BELL_DURATION_SECONDS, 5, 60) * 1000;
  state.activeVisualAlertTimeoutId = setTimeout(() => {
    hideVisualAlert();
  }, durationMs);
}

function hideVisualAlert() {
  if (!ui.visualAlertLayer) return;

  if (state.activeVisualAlertTimeoutId) {
    clearTimeout(state.activeVisualAlertTimeoutId);
    state.activeVisualAlertTimeoutId = null;
  }

  ui.visualAlertLayer.classList.remove("is-active");
  ui.visualAlertLayer.classList.add("hidden");
  ui.visualAlertLayer.setAttribute("aria-hidden", "true");
  state.isVisualAlertVisible = false;
}

function dismissVisualAlert() {
  stopBell();
  hideVisualAlert();
  if (!ui.bellModal.classList.contains("hidden")) {
    hideBellModal();
  }
}

function handleVisualAlertLayerClick(event) {
  const card = event.target.closest(".visual-alert-card");
  if (!card) {
    dismissVisualAlert();
  }
}

/*
  Elektr maktab qo'ng'irog'iga yaqinroq signal:
  - bir nechta harmonikalar
  - yuqori tezlikdagi amplitude modulation (buzzer effekti)
  - metallik rezonans va yumshoq clipping
*/
function synthSchoolBell(ctx, outputNode, startAt, endAt) {
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(0.95, startAt + 0.04);
  envelope.gain.setValueAtTime(0.95, Math.max(startAt + 0.06, endAt - 0.06));
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt + 0.22);
  envelope.connect(outputNode);

  const mix = ctx.createGain();
  mix.gain.setValueAtTime(1, startAt);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(1550, startAt);
  bandpass.Q.setValueAtTime(0.78, startAt);

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.setValueAtTime(170, startAt);

  const tremoloCarrier = ctx.createGain();
  tremoloCarrier.gain.setValueAtTime(0.62, startAt);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getSoftClipCurve();
  shaper.oversample = "2x";

  const toneSpec = [
    { freq: 620, type: "triangle", gain: 0.52, detune: -5 },
    { freq: 1240, type: "triangle", gain: 0.34, detune: 4 },
    { freq: 1840, type: "sine", gain: 0.15, detune: 3 },
    { freq: 310, type: "sawtooth", gain: 0.2, detune: -3 }
  ];

  toneSpec.forEach((tone) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.freq, startAt);
    osc.detune.setValueAtTime(tone.detune, startAt);
    osc.detune.linearRampToValueAtTime(tone.detune * 0.4, endAt);

    gain.gain.setValueAtTime(tone.gain, startAt);

    osc.connect(gain);
    gain.connect(mix);
    osc.start(startAt);
    osc.stop(endAt + 0.25);
  });

  for (let t = startAt; t < endAt; t += 0.11) {
    addNoiseClick(ctx, mix, t, 0.01, 0.085);
  }

  const tremoloOsc = ctx.createOscillator();
  tremoloOsc.type = "square";
  tremoloOsc.frequency.setValueAtTime(15.5, startAt);

  const tremoloDepth = ctx.createGain();
  tremoloDepth.gain.setValueAtTime(0.34, startAt);
  tremoloOsc.connect(tremoloDepth);
  tremoloDepth.connect(tremoloCarrier.gain);

  mix.connect(bandpass);
  bandpass.connect(highpass);
  highpass.connect(shaper);
  shaper.connect(tremoloCarrier);
  tremoloCarrier.connect(envelope);

  tremoloOsc.start(startAt);
  tremoloOsc.stop(endAt + 0.25);

  setTimeout(() => {
    try {
      mix.disconnect();
      bandpass.disconnect();
      highpass.disconnect();
      shaper.disconnect();
      tremoloCarrier.disconnect();
      envelope.disconnect();
    } catch (error) {}
  }, Math.ceil((endAt - ctx.currentTime + 1) * 1000));
}

function addNoiseClick(ctx, outputNode, when, duration, level) {
  const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  source.buffer = buffer;
  source.connect(gain);
  gain.connect(outputNode);
  source.start(when);
  source.stop(when + duration + 0.02);
}

function getSoftClipCurve() {
  if (state.softClipCurve) {
    return state.softClipCurve;
  }

  const amount = 2.5;
  const sampleCount = 1024;
  const curve = new Float32Array(sampleCount);

  for (let i = 0; i < sampleCount; i += 1) {
    const x = (i / (sampleCount - 1)) * 2 - 1;
    curve[i] = Math.tanh(amount * x);
  }

  state.softClipCurve = curve;
  return curve;
}

function createOutputLimiter(ctx, startAt, stopAt) {
  const preGain = ctx.createGain();
  preGain.gain.setValueAtTime(1.25, startAt);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-20, startAt);
  compressor.knee.setValueAtTime(16, startAt);
  compressor.ratio.setValueAtTime(12, startAt);
  compressor.attack.setValueAtTime(0.003, startAt);
  compressor.release.setValueAtTime(0.2, startAt);

  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(MAX_OUTPUT_GAIN, startAt);
  outGain.gain.setValueAtTime(MAX_OUTPUT_GAIN, stopAt);

  preGain.connect(compressor);
  compressor.connect(outGain);
  outGain.connect(ctx.destination);

  setTimeout(() => {
    try {
      preGain.disconnect();
      compressor.disconnect();
      outGain.disconnect();
    } catch (error) {}
  }, Math.ceil((stopAt - ctx.currentTime + 1) * 1000));

  return preGain;
}

function setupReliability() {
  requestWakeLock();
  setInterval(() => {
    if (document.visibilityState === "visible") {
      requestWakeLock();
    }
  }, 30000);
}

function startLessonCheckLoop() {
  if (state.lessonCheckTimerId) {
    clearInterval(state.lessonCheckTimerId);
    state.lessonCheckTimerId = null;
  }

  const intervalMs = state.isLowPerformanceDevice ? LOW_PERFORMANCE_CHECK_INTERVAL_MS : CHECK_INTERVAL_MS;
  state.lessonCheckTimerId = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    checkLessons();
  }, intervalMs);
}

function stopLessonCheckLoop() {
  if (!state.lessonCheckTimerId) return;
  clearInterval(state.lessonCheckTimerId);
  state.lessonCheckTimerId = null;
}

function detectLowPerformanceDevice() {
  try {
    const memory = Number(navigator.deviceMemory || 0);
    const cores = Number(navigator.hardwareConcurrency || 0);
    const reducedMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ua = String(navigator.userAgent || "").toLowerCase();
    const isMobile = /android|iphone|ipad|ipod|mobile|tablet/.test(ua);

    if (reducedMotion) return true;
    // Mobil qurilmalarda barqaror ishlash uchun doim performance-mode yoqiladi.
    if (isMobile) return true;
    if (memory > 0 && memory <= 4) return true;
    if (cores > 0 && cores <= 4) return true;
    return false;
  } catch (error) {
    return false;
  }
}

function applyAutoPerformanceMode() {
  if (!state.isLowPerformanceDevice) return;
  if (state.settings.autoPerformanceApplied && !state.settings.premiumFx) return;

  state.settings = normalizeSettings({
    ...state.settings,
    premiumFx: false,
    autoPerformanceApplied: true
  });
  saveSettings();
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") {
    state.accessLastTickMs = Date.now();
    if (!DISABLE_SUBSCRIPTION_GATE) {
      verifySubscription(false);
    }
    startLessonCheckLoop();
    checkLessons();
    requestWakeLock();
  } else {
    state.accessLastTickMs = 0;
    saveAccessState(true);
    stopLessonCheckLoop();
    if (state.wakeLock) {
      state.wakeLock.release().catch(() => {});
      state.wakeLock = null;
    }
  }
}

function handleNetworkOnline() {
  if (shouldSyncUsersToServer()) {
    flushPendingClientRegistration();
  }
  if (!DISABLE_SUBSCRIPTION_GATE) {
    verifySubscription(true);
  }
}

function requestWakeLock() {
  if (!("wakeLock" in navigator) || document.visibilityState !== "visible") {
    return;
  }
  navigator.wakeLock
    .request("screen")
    .then((lock) => {
      state.wakeLock = lock;
      lock.addEventListener("release", () => {
        state.wakeLock = null;
      });
    })
    .catch(() => {});
}

function requestNotificationPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

function notifyLessonEvent(title, body) {
  if (!state.settings.notifications) return;
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;
  new Notification(title, {
    body,
    silent: false
  });
}

function openSettingsModal() {
  if (!ensureSubscriptionAccess()) return;
  applySettingsToForm();
  const settingsPage = getSettingsPage();
  if (settingsPage) {
    scrollToComfortSection(settingsPage);
    return;
  }
  if (!ui.settingsModal) return;
  ui.settingsModal.classList.remove("hidden");
  ui.settingsModal.setAttribute("aria-hidden", "false");
}

function closeSettingsModal() {
  const settingsPage = getSettingsPage();
  if (settingsPage) {
    const homeSection = document.querySelector(".stats-panel.profile-panel");
    scrollToComfortSection(homeSection || settingsPage);
    return;
  }
  if (!ui.settingsModal) return;
  ui.settingsModal.classList.add("hidden");
  ui.settingsModal.setAttribute("aria-hidden", "true");
}

function handleSettingsBackdrop(event) {
  if (state.settingsPageMode) return;
  if (event.target.closest("[data-close-settings='true']")) {
    closeSettingsModal();
  }
}

function getSettingsPage() {
  if (!state.settingsPageMode || !ui.settingsForm) return null;
  return ui.settingsForm.closest(".app-page");
}

function handleGlobalEscape(event) {
  if (event.key !== "Escape") return;
  if (!ui.subscriptionModal.classList.contains("hidden")) return;
  if (!ui.welcomeModal.classList.contains("hidden")) return;
  if (!ui.settingsModal.classList.contains("hidden")) {
    closeSettingsModal();
  }
  if (!ui.bellModal.classList.contains("hidden")) {
    hideBellModal();
  }
  if (state.isVisualAlertVisible) {
    hideVisualAlert();
  }
}

function startSubscriptionGate() {
  queueCurrentUserRegistration();
  if (DISABLE_SUBSCRIPTION_GATE) {
    setSubscriptionState({
      checking: false,
      active: true,
      reason: "active",
      endAt: "9999-12-31T23:59:59.999Z",
      userId: getCurrentSubscriptionUserId(),
      remainingDays: null,
      lifetime: true,
      manual: true,
      usingCache: true
    });
    return;
  }
  setSubscriptionState({
    checking: true,
    active: false,
    reason: "checking",
    endAt: "",
    userId: "",
    remainingDays: 0,
    lifetime: false,
    manual: false,
    usingCache: false
  });
  verifySubscription(false);
}

function setAwaitingNameState() {
  setSubscriptionState({
    checking: false,
    active: false,
    reason: "awaiting_name",
    endAt: "",
    userId: "",
    remainingDays: 0,
    lifetime: false,
    manual: false,
    usingCache: false
  });
}

function ensureSubscriptionAccess() {
  if (!hasActiveAccess()) {
    setAwaitingNameState();
    maybeShowWelcomeModal();
    return false;
  }
  if (DISABLE_SUBSCRIPTION_GATE) return true;
  if (state.subscription.active) return true;
  renderSubscriptionModal();
  return false;
}

function getCurrentSubscriptionUserId() {
  const user = getTelegramUserInfo() || getLocalFallbackUserInfo();
  return String((user && user.telegramId) || "").trim();
}

async function verifySubscription(forceRefresh) {
  if (DISABLE_SUBSCRIPTION_GATE) {
    if (!state.subscription.active || state.subscription.reason !== "active") {
      setSubscriptionState({
        checking: false,
        active: true,
        reason: "active",
        endAt: "9999-12-31T23:59:59.999Z",
        userId: getCurrentSubscriptionUserId(),
        remainingDays: null,
        lifetime: true,
        manual: true,
        usingCache: true
      });
    }
    return true;
  }

  if (state.subscription.checking && !forceRefresh) {
    return state.subscription.active;
  }

  const requestId = state.subscriptionRequestId + 1;
  state.subscriptionRequestId = requestId;
  const isCurrentRequest = () => state.subscriptionRequestId === requestId;
  const applyIfCurrent = (nextState) => {
    if (!isCurrentRequest()) return false;
    setSubscriptionState(nextState);
    return true;
  };
  const clearWatchdog = () => {
    if (!isCurrentRequest()) return;
    if (state.subscriptionWatchdogId) {
      clearTimeout(state.subscriptionWatchdogId);
      state.subscriptionWatchdogId = null;
    }
  };

  const telegramUser = getTelegramUserInfo();
  const activeUser = telegramUser || getLocalFallbackUserInfo();
  const userId = String((activeUser && activeUser.telegramId) || "").trim();
  const cache = loadSubscriptionCache();
  const cacheEndAt = cache ? String(cache.endAt || "") : "";
  const cacheEndMs = Date.parse(cacheEndAt);
  const cacheExpired = Boolean(cacheEndAt) && !Number.isNaN(cacheEndMs) && cacheEndMs <= Date.now();
  const canUseCachedSubscription = canUseSubscriptionCache(cache, userId);
  const effectiveUser = buildUserIdentity(activeUser, userId);

  if (!telegramUser && canUseLocalDevBypass()) {
    const devUser = getLocalDevUserInfo();
    applyIfCurrent({
      checking: false,
      active: true,
      reason: "active",
      endAt: "",
      userId: devUser.telegramId,
      remainingDays: null,
      lifetime: true,
      manual: false,
      usingCache: true
    });
    maybeShowWelcomeModal();
    clearWatchdog();
    return true;
  }

  if (!userId) {
    applyIfCurrent({
      checking: false,
      active: false,
      reason: "telegram_required",
      endAt: "",
      userId: "",
      remainingDays: 0,
      lifetime: false,
      manual: false,
      usingCache: false
    });
    clearWatchdog();
    return false;
  }

  // Obuna holatidan qat'i nazar user ro'yxatga tushishi uchun register navbatiga qo'yamiz.
  queueClientRegistration(effectiveUser);

  // Tez ochilish uchun oxirgi faol holatni vaqtincha ishlatamiz.
  if (!forceRefresh && canUseCachedSubscription) {
    applyIfCurrent({
      checking: false,
      active: true,
      reason: "active",
      endAt: cache.endAt || "",
      userId,
      remainingDays: cache.lifetime ? null : normalizeRemainingDays(cache.remainingDays, cache.endAt),
      lifetime: Boolean(cache.lifetime),
      manual: false,
      usingCache: true
    });
    queueClientRegistration(effectiveUser);
    maybeShowWelcomeModal();
    setTimeout(() => {
      if (isCurrentRequest()) {
        verifySubscription(true);
      }
    }, 250);
    clearWatchdog();
    return true;
  }

  const candidates = getSubscriptionApiCandidates();
  if (candidates.length === 0) {
    if (canUseCachedSubscription) {
      applyIfCurrent({
        checking: false,
        active: true,
        reason: "active",
        endAt: cache.endAt || "",
        userId,
        remainingDays: cache.lifetime ? null : normalizeRemainingDays(cache.remainingDays, cache.endAt),
        lifetime: Boolean(cache.lifetime),
        manual: false,
        usingCache: true
      });
      queueClientRegistration(effectiveUser);
      maybeShowWelcomeModal();
      clearWatchdog();
      return true;
    }

    applyIfCurrent({
      checking: false,
      active: false,
      reason: cacheExpired ? "expired" : "api_missing",
      endAt: cacheExpired ? cacheEndAt : "",
      userId,
      remainingDays: 0,
      lifetime: false,
      manual: false,
      usingCache: false
    });
    clearWatchdog();
    return false;
  }

  const silentRefresh = !forceRefresh && !state.subscription.active;
  if (!silentRefresh) {
    applyIfCurrent({
      checking: true,
      active: false,
      reason: "checking",
      endAt: cacheEndAt,
      userId,
      remainingDays: 0,
      lifetime: false,
      manual: false,
      usingCache: false
    });
  }

  clearWatchdog();
  state.subscriptionWatchdogId = setTimeout(() => {
    if (!isCurrentRequest()) return;
    if (canUseCachedSubscription) {
      setSubscriptionState({
        checking: false,
        active: true,
        reason: "active",
        endAt: cache.endAt || "",
        userId,
        remainingDays: cache.lifetime ? null : normalizeRemainingDays(cache.remainingDays, cache.endAt),
        lifetime: Boolean(cache.lifetime),
        manual: false,
        usingCache: true
      });
      queueClientRegistration(effectiveUser);
      maybeShowWelcomeModal();
      return;
    }
    setSubscriptionState({
      checking: false,
      active: false,
      reason: "server_error",
      endAt: cacheExpired ? cacheEndAt : "",
      userId,
      remainingDays: 0,
      lifetime: false,
      manual: false,
      usingCache: false
    });
  }, SUBSCRIPTION_CHECK_WATCHDOG_MS);

  try {
    // Avval register qilamiz: user admin panel ro'yxatiga darhol tushadi.
    const registrationResult = await registerClientUser(effectiveUser);
    if (!isCurrentRequest()) {
      return state.subscription.active;
    }
    let statusPayload =
      registrationResult &&
      registrationResult.subscription &&
      typeof registrationResult.subscription === "object"
        ? registrationResult.subscription
        : null;

    if (!statusPayload) {
      statusPayload = await fetchSubscriptionStatus(userId);
    }

    const endAt = typeof statusPayload.endAt === "string" ? statusPayload.endAt : "";
    const lifetime = Boolean(statusPayload.lifetime) || endAt === "9999-12-31T23:59:59.999Z";
    const remainingDays = lifetime ? null : normalizeRemainingDays(statusPayload.remainingDays, endAt);
    const active = Boolean(statusPayload.active);
    const expired = endAt && !Number.isNaN(Date.parse(endAt)) && Date.parse(endAt) <= Date.now();

    saveSubscriptionCache({
      userId,
      active,
      endAt,
      remainingDays,
      lifetime,
      manualCode: false,
      localBypass: false,
      checkedAt: new Date().toISOString()
    });

    applyIfCurrent({
      checking: false,
      active,
      reason: active ? "active" : expired ? "expired" : "inactive",
      endAt,
      userId,
      remainingDays,
      lifetime,
      manual: false,
      usingCache: false
    });

    if (active) {
      maybeShowWelcomeModal();
      clearWatchdog();
      return true;
    }
    clearWatchdog();
    return false;
  } catch (error) {
    if (!isCurrentRequest()) {
      return state.subscription.active;
    }
    queueClientRegistration(effectiveUser);
    if (canUseCachedSubscription) {
      applyIfCurrent({
        checking: false,
        active: true,
        reason: "active",
        endAt: cache.endAt || "",
        userId,
        remainingDays: cache.lifetime ? null : normalizeRemainingDays(cache.remainingDays, cache.endAt),
        lifetime: Boolean(cache.lifetime),
        manual: false,
        usingCache: true
      });
      maybeShowWelcomeModal();
      clearWatchdog();
      return true;
    }

    applyIfCurrent({
      checking: false,
      active: false,
      reason: "server_error",
      endAt: cacheExpired ? cacheEndAt : "",
      userId,
      remainingDays: 0,
      lifetime: false,
      manual: false,
      usingCache: false
    });
    clearWatchdog();
    return false;
  } finally {
    clearWatchdog();
  }
}

function setSubscriptionState(nextState) {
  state.subscription = {
    ...state.subscription,
    ...nextState,
    apiBase: getActiveSubscriptionApiBase()
  };

  if (state.subscription.active) {
    scheduleSubscriptionChecks();
  } else if (state.subscriptionTimerId) {
    clearInterval(state.subscriptionTimerId);
    state.subscriptionTimerId = null;
  }

  applySubscriptionLock();
  renderSubscriptionModal();
  updateSubscriptionBadge();
}

function applySubscriptionLock() {
  const isLocked = !state.subscription.active;
  document.body.classList.toggle("subscription-locked", isLocked);

  if (!isLocked) {
    return;
  }

  const waitingName = state.subscription.reason === "awaiting_name";

  stopBell();
  hideVisualAlert();

  if (!ui.bellModal.classList.contains("hidden")) {
    hideBellModal();
  }
  if (!ui.settingsModal.classList.contains("hidden")) {
    closeSettingsModal();
  }
  if (!waitingName && !ui.welcomeModal.classList.contains("hidden")) {
    closeWelcomeModal();
  }
}

function renderSubscriptionModal() {
  if (state.subscription.reason === "awaiting_name") {
    ui.subscriptionModal.classList.add("hidden");
    ui.subscriptionModal.setAttribute("aria-hidden", "true");
    return;
  }

  if (state.subscription.active) {
    ui.subscriptionModal.classList.add("hidden");
    ui.subscriptionModal.setAttribute("aria-hidden", "true");
    return;
  }

  const reason = state.subscription.reason || "inactive";
  const isChecking = Boolean(state.subscription.checking);
  let titleKey = "subscription_inactive_title";
  let textKey = "subscription_inactive_text";

  if (isChecking) {
    titleKey = "subscription_checking_title";
    textKey = "subscription_checking_text";
  } else if (reason === "expired") {
    titleKey = "subscription_expired_title";
    textKey = "subscription_expired_text";
  } else if (reason === "telegram_required") {
    titleKey = "subscription_telegram_required_title";
    textKey = "subscription_telegram_required_text";
  } else if (reason === "server_error") {
    titleKey = "subscription_server_error_title";
    textKey = "subscription_server_error_text";
  } else if (reason === "api_missing") {
    titleKey = "subscription_api_missing_title";
    textKey = "subscription_api_missing_text";
  }

  ui.subscriptionTitle.textContent = t(titleKey);
  ui.subscriptionText.textContent = t(textKey);
  ui.retrySubscriptionBtn.disabled = isChecking;
  ui.contactSubscriptionBtn.disabled = false;
  if (ui.subscriptionServerApiInput) {
    ui.subscriptionServerApiInput.value = getSubscriptionApiBaseForSettings();
  }
  if (ui.subscriptionTestServerBtn) {
    ui.subscriptionTestServerBtn.disabled = isChecking;
  }

  const metaParts = [];
  if (state.subscription.userId) {
    metaParts.push(`${t("subscription_user_id")}: ${state.subscription.userId}`);
  }
  if (state.subscription.apiBase) {
    metaParts.push(`API: ${state.subscription.apiBase}`);
  }
  if (state.subscription.lifetime) {
    metaParts.push(t("subscription_lifetime"));
  } else if (Number.isFinite(state.subscription.remainingDays)) {
    metaParts.push(`${t("subscription_days_left")}: ${Math.max(0, Number(state.subscription.remainingDays) || 0)}`);
  }
  if (state.subscription.endAt) {
    metaParts.push(`${t("subscription_active_until")}: ${formatSubscriptionDate(state.subscription.endAt)}`);
  }
  if (state.subscription.usingCache) {
    metaParts.push(t("subscription_using_cache"));
  }
  if (state.subscription.manual) {
    metaParts.push(t("subscription_manual_mode"));
  }

  ui.subscriptionMeta.textContent = metaParts.join(" | ");
  if (ui.subscriptionHint) {
    const fallbackUser = getTelegramUserInfo() || getLocalFallbackUserInfo();
    const userId = String(state.subscription.userId || (fallbackUser && fallbackUser.telegramId) || "").trim();
    ui.subscriptionHint.textContent = userId
      ? `${t("subscription_id_hint")} ID: ${userId}`
      : t("subscription_id_hint");
  }

  ui.subscriptionModal.classList.remove("hidden");
  ui.subscriptionModal.setAttribute("aria-hidden", "false");
}

function updateSubscriptionBadge() {
  if (!ui.subscriptionBadge) return;
  if (DISABLE_SUBSCRIPTION_GATE) {
    ui.subscriptionBadge.textContent = "";
    return;
  }

  if (state.subscription.reason === "awaiting_name") {
    ui.subscriptionBadge.textContent = "";
    return;
  }

  if (state.subscription.checking) {
    ui.subscriptionBadge.textContent = t("subscription_checking_title");
    return;
  }

  if (!state.subscription.active) {
    ui.subscriptionBadge.textContent = t("subscription_required_short");
    return;
  }

  if (state.subscription.lifetime) {
    ui.subscriptionBadge.textContent = t("subscription_lifetime");
    return;
  }

  const remainingDays = Number.isFinite(state.subscription.remainingDays) ? Math.max(0, Number(state.subscription.remainingDays) || 0) : 0;
  ui.subscriptionBadge.textContent = `${t("subscription_days_left")}: ${remainingDays}`;
}

async function handleCopySubscriptionId() {
  const fallbackUser = getTelegramUserInfo() || getLocalFallbackUserInfo();
  const userId = String(
    state.subscription.userId ||
    (fallbackUser && fallbackUser.telegramId) ||
    ""
  ).trim();

  if (!userId) {
    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = t("msg_id_missing");
    }
    return;
  }

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(userId);
    } else {
      const input = document.createElement("input");
      input.value = userId;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = `${t("msg_id_copied")} ${userId}`;
    }
  } catch (error) {
    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = userId;
    }
  }
}

function openSubscriptionContact() {
  const contactUsername = SUPPORT_CONTACT.replace(/^@/, "");
  const user = getTelegramUserInfo();
  const userId = (user && user.telegramId) || state.subscription.userId || "-";
  const displayName = (user && user.displayName) || state.settings.teacherName || "-";
  const message = [
    "Assalomu alaykum.",
    "Ilova obunasini yoqib berishingiz kerak.",
    `Telegram ID: ${userId}`,
    `Ism: ${displayName}`
  ].join("\n");
  const encoded = encodeURIComponent(message);
  const webLink = `https://t.me/${contactUsername}?text=${encoded}`;
  const tgUri = `tg://resolve?domain=${contactUsername}&text=${encoded}`;

  try {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && typeof tg.openTelegramLink === "function") {
      tg.openTelegramLink(webLink);
      return;
    }
    if (tg && typeof tg.openLink === "function") {
      tg.openLink(webLink);
      return;
    }
  } catch (error) {}

  try {
    window.location.href = tgUri;
    return;
  } catch (error) {}

  try {
    window.open(webLink, "_blank", "noopener,noreferrer");
    return;
  } catch (error) {}

  window.location.href = webLink;
}

async function handleApplySubscriptionCode() {
  const inputCode = ui.subscriptionCodeInput ? String(ui.subscriptionCodeInput.value || "").trim() : "";
  const rawCode = normalizeActivationCode(inputCode);
  if (!rawCode) {
    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = t("msg_code_required");
    }
    return;
  }
  if (ui.subscriptionCodeInput) {
    ui.subscriptionCodeInput.value = rawCode;
  }

  const telegramUser = getTelegramUserInfo();
  const activeUser = telegramUser || getLocalFallbackUserInfo();

  if (ui.applySubscriptionCodeBtn) {
    ui.applySubscriptionCodeBtn.disabled = true;
  }
  if (ui.subscriptionMeta) {
    ui.subscriptionMeta.textContent = t("subscription_checking_text");
  }

  try {
    const redeemed = await redeemActivationCode(rawCode, activeUser);
    const subscription = redeemed && redeemed.subscription ? redeemed.subscription : null;
    if (!subscription || !subscription.endAt) {
      throw new Error("Activation code redeem failed");
    }

    const endAt = String(subscription.endAt || "");
    const lifetime = Boolean(subscription.lifetime) || endAt === "9999-12-31T23:59:59.999Z";
    const remainingDays = lifetime ? null : normalizeRemainingDays(subscription.remainingDays, endAt);
    const userId = String((activeUser && activeUser.telegramId) || "");

    saveSubscriptionCache({
      userId,
      active: true,
      endAt,
      remainingDays,
      lifetime,
      manualCode: true,
      checkedAt: new Date().toISOString()
    });
    saveActivatedUserId(userId);

    if (ui.subscriptionCodeInput) {
      ui.subscriptionCodeInput.value = "";
    }
    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = lifetime
        ? t("subscription_lifetime")
        : t("msg_code_success", { endAt: formatSubscriptionDate(endAt) });
    }

    setSubscriptionState({
      checking: false,
      active: true,
      reason: "active",
      endAt,
      userId,
      remainingDays,
      lifetime,
      manual: true,
      usingCache: true
    });

    queueClientRegistration(activeUser);
    maybeShowWelcomeModal();
  } catch (error) {
    const rawMessage = String((error && error.message) || "").toLowerCase();
    let message = t("msg_code_invalid");
    const networkError =
      rawMessage.includes("failed") ||
      rawMessage.includes("network") ||
      rawMessage.includes("fetch") ||
      rawMessage.includes("base is missing");

    if (rawMessage.includes("already used")) {
      message = t("msg_code_used");
    } else if (rawMessage.includes("not found") || rawMessage.includes("invalid")) {
      message = t("msg_code_invalid");
    } else if (networkError) {
      message = t("msg_code_network");
    }

    if (networkError) {
      const fallback = applyOfflineCodeFallback(rawCode, activeUser);
      if (fallback.ok) {
        queuePendingCodeRedeem(rawCode, activeUser);
        queueClientRegistration(activeUser);
        if (ui.subscriptionCodeInput) {
          ui.subscriptionCodeInput.value = "";
        }
        if (ui.subscriptionMeta) {
          ui.subscriptionMeta.textContent = t("msg_code_offline_enabled");
        }
        maybeShowWelcomeModal();
        return;
      }
      if (fallback.used) {
        message = t("msg_code_used");
      }
    }

    if (ui.subscriptionMeta) {
      ui.subscriptionMeta.textContent = message;
    }
  } finally {
    if (ui.applySubscriptionCodeBtn) {
      ui.applySubscriptionCodeBtn.disabled = false;
    }
  }
}

function scheduleSubscriptionChecks() {
  if (DISABLE_SUBSCRIPTION_GATE) {
    if (state.subscriptionTimerId) {
      clearInterval(state.subscriptionTimerId);
      state.subscriptionTimerId = null;
    }
    return;
  }

  if (state.subscriptionTimerId) {
    clearInterval(state.subscriptionTimerId);
  }

  state.subscriptionTimerId = setInterval(() => {
    verifySubscription(false);
  }, SUBSCRIPTION_RECHECK_MS);
}

function canUseSubscriptionCache(cache, userId) {
  if (!cache || typeof cache !== "object") return false;
  const cacheUserId = String(cache.userId || "").trim();
  const activeUserId = String(userId || "").trim();
  const isCodeBasedAccess = Boolean(cache.localBypass) || Boolean(cache.manualCode);
  if (!isCodeBasedAccess && cacheUserId && activeUserId && cacheUserId !== activeUserId) return false;
  if (!cache.active) return false;

  const endAt = Date.parse(String(cache.endAt || ""));
  if (Number.isNaN(endAt)) return false;
  if (Date.now() >= endAt) return false;
  return true;
}

function normalizeRemainingDays(value, endAt) {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.floor(numeric);
  }

  const endMs = Date.parse(String(endAt || ""));
  if (!Number.isFinite(endMs)) return 0;
  return Math.max(0, Math.ceil((endMs - Date.now()) / ONE_DAY_MS));
}

function loadSubscriptionCache() {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (error) {
    return null;
  }
}

function loadManualSubscriptionSnapshot() {
  try {
    const raw = localStorage.getItem(MANUAL_SUBSCRIPTION_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (error) {
    return null;
  }
}

function saveManualSubscriptionSnapshot(payload) {
  try {
    const nextPayload = payload && typeof payload === "object" ? { ...payload } : null;
    if (!nextPayload) return;
    if (!nextPayload.active) return;
    if (!nextPayload.endAt) return;
    localStorage.setItem(MANUAL_SUBSCRIPTION_SNAPSHOT_KEY, JSON.stringify(nextPayload));
  } catch (error) {}
}

function selectBestSubscriptionCache(primary, backup) {
  const primaryCache = primary && typeof primary === "object" ? primary : null;
  const backupCache = backup && typeof backup === "object" ? backup : null;
  if (!primaryCache) return backupCache;
  if (!backupCache) return primaryCache;

  const primaryEndMs = Date.parse(String(primaryCache.endAt || ""));
  const backupEndMs = Date.parse(String(backupCache.endAt || ""));

  if (!primaryCache.manualCode && (backupCache.manualCode || backupCache.localBypass)) {
    return backupCache;
  }
  if (Number.isFinite(backupEndMs) && (!Number.isFinite(primaryEndMs) || backupEndMs > primaryEndMs)) {
    return backupCache;
  }
  return primaryCache;
}

function saveSubscriptionCache(payload) {
  try {
    const nextPayload = payload && typeof payload === "object" ? { ...payload } : null;
    if (!nextPayload) return;

    const existing = loadSubscriptionCache();
    if (
      existing &&
      typeof existing === "object" &&
      String(existing.userId || "").trim() &&
      String(existing.userId || "").trim() === String(nextPayload.userId || "").trim() &&
      Boolean(existing.manualCode) &&
      typeof nextPayload.manualCode !== "boolean"
    ) {
      nextPayload.manualCode = true;
    }

    localStorage.setItem(SUBSCRIPTION_CACHE_KEY, JSON.stringify(nextPayload));
    if (Boolean(nextPayload.manualCode) || Boolean(nextPayload.localBypass)) {
      saveManualSubscriptionSnapshot(nextPayload);
    }
  } catch (error) {}
}

function getTelegramUserInfo() {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!tg) return null;

  try {
    if (typeof tg.ready === "function") {
      tg.ready();
    }
  } catch (error) {}

  const user = tg.initDataUnsafe && tg.initDataUnsafe.user;
  if (!user || !user.id) return null;

  const firstName = String(user.first_name || "").trim();
  const lastName = String(user.last_name || "").trim();
  const username = String(user.username || "").trim();
  const fullName = `${firstName} ${lastName}`.trim();

  return {
    telegramId: String(user.id),
    firstName,
    lastName,
    username,
    displayName: fullName || username || String(user.id)
  };
}

function canUseLocalDevBypass() {
  if (!ALLOW_LOCAL_DEV_BYPASS) return false;
  if (typeof window === "undefined" || typeof location === "undefined") return false;

  const host = String(location.hostname || "").toLowerCase();
  const isLocalHost = host === "localhost" || host === "127.0.0.1" || host === "::1";
  const isFileProtocol = String(location.protocol || "") === "file:";
  return isLocalHost || isFileProtocol;
}

function getLocalDevUserInfo() {
  const key = "ustoz_dev_telegram_id";
  let value = "";
  try {
    value = String(localStorage.getItem(key) || "").trim();
    if (!value) {
      value = `dev-${Math.random().toString(16).slice(2, 10)}`;
      localStorage.setItem(key, value);
    }
  } catch (error) {
    value = "dev-local-user";
  }
  return {
    telegramId: value,
    firstName: "Local",
    lastName: "Dev",
    username: "localdev",
    displayName: "Local Dev"
  };
}

function getLocalFallbackUserInfo() {
  const key = "ustoz_local_user_id";
  let value = "";

  try {
    value = String(localStorage.getItem(key) || "").trim();
    if (!value) {
      value = `local-${Math.random().toString(16).slice(2, 12)}`;
      localStorage.setItem(key, value);
    }
  } catch (error) {
    value = `local-${Date.now()}`;
  }

  const displayName = String(state.settings.teacherName || "").trim() || "Ustoz";

  return {
    telegramId: value,
    firstName: "",
    lastName: "",
    username: "",
    displayName
  };
}

async function registerClientUser(telegramUser) {
  const payload = {
    telegramId: telegramUser.telegramId,
    firstName: telegramUser.firstName,
    lastName: telegramUser.lastName,
    username: telegramUser.username,
    displayName: telegramUser.displayName,
    teacherName: state.settings.teacherName
  };

  return subscriptionApiRequest("/api/client/register", {
    method: "POST",
    body: payload
  });
}

async function redeemActivationCode(code, telegramUser) {
  const payload = {
    telegramId: telegramUser.telegramId,
    firstName: telegramUser.firstName,
    lastName: telegramUser.lastName,
    username: telegramUser.username,
    displayName: telegramUser.displayName,
    teacherName: state.settings.teacherName,
    code: String(code || "").trim()
  };

  return subscriptionApiRequest("/api/client/redeem-activation-code", {
    method: "POST",
    body: payload
  });
}

function applyOfflineCodeFallback(code, telegramUser) {
  const normalizedCode = normalizeActivationCode(code);
  const isValidFormat = /^UC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizedCode);
  if (!isValidFormat) {
    return { ok: false, used: false };
  }

  const usedCodes = loadLocalRedeemedCodes();
  if (usedCodes.includes(normalizedCode)) {
    return { ok: false, used: true };
  }

  usedCodes.push(normalizedCode);
  saveLocalRedeemedCodes(usedCodes);

  const userId = String((telegramUser && telegramUser.telegramId) || "").trim();
  const endAt = new Date(Date.now() + OFFLINE_FALLBACK_DAYS * ONE_DAY_MS).toISOString();
  saveSubscriptionCache({
    userId,
    active: true,
    endAt,
    remainingDays: OFFLINE_FALLBACK_DAYS,
    lifetime: false,
    manualCode: true,
    localBypass: true,
    checkedAt: new Date().toISOString()
  });
  saveActivatedUserId(userId);

  setSubscriptionState({
    checking: false,
    active: true,
    reason: "active",
    endAt,
    userId,
    remainingDays: OFFLINE_FALLBACK_DAYS,
    lifetime: false,
    manual: true,
    usingCache: true
  });

  return { ok: true, used: false };
}

function loadLocalRedeemedCodes() {
  try {
    const raw = localStorage.getItem(LOCAL_REDEEMED_CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => String(item || "").trim().toUpperCase()).filter(Boolean);
  } catch (error) {
    return [];
  }
}

function saveLocalRedeemedCodes(codes) {
  try {
    const unique = Array.from(new Set((Array.isArray(codes) ? codes : []).map((item) => String(item || "").trim().toUpperCase()).filter(Boolean)));
    localStorage.setItem(LOCAL_REDEEMED_CODES_KEY, JSON.stringify(unique.slice(-500)));
  } catch (error) {}
}

function normalizeActivationCode(value) {
  let code = String(value || "").trim().toUpperCase();
  if (!code) return "";

  // Convert all dash-like symbols to regular hyphen and remove spaces.
  code = code.replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "");
  if (!code) return "";

  if (/^UC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    return code;
  }

  const stripped = code.replace(/^UC-?/, "").replace(/-/g, "");
  if (/^[A-Z0-9]{12}$/.test(stripped)) {
    return `UC-${stripped.slice(0, 4)}-${stripped.slice(4, 8)}-${stripped.slice(8, 12)}`;
  }

  return code;
}

function buildUserIdentity(user, forcedTelegramId) {
  const telegramId = String(forcedTelegramId || (user && user.telegramId) || "").trim();
  return {
    telegramId,
    firstName: String((user && user.firstName) || "").trim(),
    lastName: String((user && user.lastName) || "").trim(),
    username: String((user && user.username) || "").trim(),
    displayName: String((user && user.displayName) || "").trim() || String(state.settings.teacherName || "").trim() || telegramId
  };
}

function queuePendingCodeRedeem(code, user) {
  const normalized = normalizePendingCodeRedeemEntry(code, user);
  if (!normalized) return;

  const queue = loadPendingCodeRedeemQueue();
  const exists = queue.some((item) => item.code === normalized.code && item.telegramId === normalized.telegramId);
  if (!exists) {
    queue.push(normalized);
    savePendingCodeRedeemQueue(queue);
  }
  flushPendingCodeRedeemQueue();
}

async function flushPendingCodeRedeemQueue() {
  if (state.isFlushingPendingRedeem) return false;

  const queue = loadPendingCodeRedeemQueue();
  if (!queue.length) return false;

  state.isFlushingPendingRedeem = true;
  let changed = false;

  try {
    const nextQueue = [];

    for (const item of queue) {
      try {
        const redeemed = await redeemActivationCode(item.code, item);
        const subscription = redeemed && redeemed.subscription ? redeemed.subscription : null;
        if (subscription && subscription.endAt) {
          const endAt = String(subscription.endAt || "");
          const lifetime = Boolean(subscription.lifetime) || endAt === "9999-12-31T23:59:59.999Z";
          const remainingDays = lifetime ? null : normalizeRemainingDays(subscription.remainingDays, endAt);
          saveSubscriptionCache({
            userId: item.telegramId,
            active: true,
            endAt,
            remainingDays,
            lifetime,
            manualCode: true,
            checkedAt: new Date().toISOString()
          });
        }
        saveActivatedUserId(item.telegramId);
        queueClientRegistration(item);
        changed = true;
      } catch (error) {
        nextQueue.push(item);
      }
    }

    if (nextQueue.length !== queue.length || changed) {
      savePendingCodeRedeemQueue(nextQueue);
    }
    return changed;
  } finally {
    state.isFlushingPendingRedeem = false;
  }
}

function normalizePendingCodeRedeemEntry(code, user) {
  const normalizedCode = normalizeActivationCode(code);
  const telegramId = String((user && user.telegramId) || "").trim();
  if (!normalizedCode || !telegramId) return null;

  return {
    code: normalizedCode,
    telegramId,
    firstName: String((user && user.firstName) || "").trim(),
    lastName: String((user && user.lastName) || "").trim(),
    username: String((user && user.username) || "").trim(),
    displayName: String((user && user.displayName) || "").trim(),
    teacherName: String(state.settings.teacherName || "").trim(),
    queuedAt: new Date().toISOString()
  };
}

function loadPendingCodeRedeemQueue() {
  try {
    const raw = localStorage.getItem(PENDING_REDEEM_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        return normalizePendingCodeRedeemEntry(item.code, item);
      })
      .filter(Boolean)
      .slice(-50);
  } catch (error) {
    return [];
  }
}

function savePendingCodeRedeemQueue(queue) {
  try {
    const safe = Array.isArray(queue) ? queue : [];
    localStorage.setItem(PENDING_REDEEM_QUEUE_KEY, JSON.stringify(safe.slice(-50)));
  } catch (error) {}
}

function saveActivatedUserId(userId) {
  const safeId = String(userId || "").trim();
  if (!safeId) return;
  try {
    localStorage.setItem(ACTIVATED_USER_ID_KEY, safeId);
  } catch (error) {}
}

function loadActivatedUserId() {
  try {
    return String(localStorage.getItem(ACTIVATED_USER_ID_KEY) || "").trim();
  } catch (error) {
    return "";
  }
}

function queueClientRegistration(user) {
  const normalized = normalizeClientRegistrationUser(user);
  if (!normalized) return;
  savePendingClientRegistration(normalized);
  flushPendingClientRegistration();
}

async function flushPendingClientRegistration() {
  if (state.isFlushingPendingRegister) return false;

  const pending = loadPendingClientRegistration();
  if (!pending || !pending.telegramId) {
    return false;
  }

  state.isFlushingPendingRegister = true;
  try {
    await registerClientUser(pending);
    clearPendingClientRegistration();
    return true;
  } catch (error) {
    return false;
  } finally {
    state.isFlushingPendingRegister = false;
  }
}

function normalizeClientRegistrationUser(user) {
  if (!user || typeof user !== "object") return null;

  const telegramId = String(user.telegramId || user.userId || "").trim();
  if (!telegramId) return null;

  const firstName = String(user.firstName || "").trim();
  const lastName = String(user.lastName || "").trim();
  const username = String(user.username || "").trim();
  const displayName = String(user.displayName || "").trim() || String(state.settings.teacherName || "").trim() || telegramId;

  return {
    telegramId,
    firstName,
    lastName,
    username,
    displayName
  };
}

function queueCurrentUserRegistration() {
  if (!shouldSyncUsersToServer()) return false;
  const telegramUser = getTelegramUserInfo();
  const activeUser = telegramUser || getLocalFallbackUserInfo();
  const userId = String((activeUser && activeUser.telegramId) || "").trim();
  if (!userId) return false;
  const effectiveUser = buildUserIdentity(activeUser, userId);
  queueClientRegistration(effectiveUser);
  return true;
}

function savePendingClientRegistration(user) {
  try {
    localStorage.setItem(
      PENDING_CLIENT_REGISTER_KEY,
      JSON.stringify({
        telegramId: String(user.telegramId || "").trim(),
        firstName: String(user.firstName || "").trim(),
        lastName: String(user.lastName || "").trim(),
        username: String(user.username || "").trim(),
        displayName: String(user.displayName || "").trim(),
        teacherName: String(state.settings.teacherName || "").trim(),
        queuedAt: new Date().toISOString()
      })
    );
  } catch (error) {}
}

function loadPendingClientRegistration() {
  try {
    const raw = localStorage.getItem(PENDING_CLIENT_REGISTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return normalizeClientRegistrationUser(parsed);
  } catch (error) {
    return null;
  }
}

function clearPendingClientRegistration() {
  try {
    localStorage.removeItem(PENDING_CLIENT_REGISTER_KEY);
  } catch (error) {}
}

async function fetchSubscriptionStatus(userId) {
  const safeId = encodeURIComponent(String(userId || ""));
  return subscriptionApiRequest(`/api/client/subscription-status?telegramId=${safeId}`, {
    method: "GET"
  });
}

async function subscriptionApiRequest(path, options) {
  const method = (options && options.method) || "GET";
  const body = options && options.body ? options.body : undefined;
  const candidates = getSubscriptionApiCandidates();
  if (candidates.length === 0) {
    throw new Error("Subscription API base is missing");
  }

  let lastError = null;

  for (const base of candidates) {
    const url = `${base}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SUBSCRIPTION_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json"
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json || json.ok === false) {
        const serverMessage =
          json && typeof json.error === "string" && json.error.trim()
            ? json.error.trim()
            : `Subscription API request failed (${response.status})`;
        throw new Error(serverMessage);
      }

      setActiveSubscriptionApiBase(base);
      return json;
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (lastError) {
    throw lastError;
  }

  throw new Error("Subscription API request failed");
}

function formatSubscriptionDate(isoString) {
  const value = Date.parse(String(isoString || ""));
  if (Number.isNaN(value)) return "-";
  const date = new Date(value);
  return date.toLocaleString(getLocale(), {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      state.settings = { ...DEFAULT_SETTINGS };
      return;
    }
    const parsed = JSON.parse(raw);
    state.settings = normalizeSettings({ ...DEFAULT_SETTINGS, ...parsed });
  } catch (error) {
    state.settings = { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    return { ok: true, warning: "" };
  } catch (error) {
    // Katta rasm localStorage limiti oshib ketganda, rasmni olib tashlab qayta saqlab ko'ramiz.
    if (isStorageQuotaError(error) && state.settings.teacherPhoto) {
      try {
        const fallbackSettings = { ...state.settings, teacherPhoto: "" };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(fallbackSettings));
        state.settings.teacherPhoto = "";
        return { ok: true, warning: "photo_removed" };
      } catch (secondError) {}
    }
    if (!isStorageAvailable()) {
      setFormMessage(t("msg_storage_unavailable"), true);
    } else {
      setFormMessage(t("msg_storage_error"), true);
    }
    return { ok: false, warning: "" };
  }
}

function normalizeSettings(raw) {
  const safeTeacherName =
    String(raw.teacherName || DEFAULT_SETTINGS.teacherName).trim().slice(0, 40) || DEFAULT_SETTINGS.teacherName;
  const inferredOnboarded = safeTeacherName !== DEFAULT_SETTINGS.teacherName;

  return {
    teacherName: safeTeacherName,
    teacherPhoto: typeof raw.teacherPhoto === "string" ? raw.teacherPhoto : "",
    hasOnboarded: raw.hasOnboarded === undefined ? inferredOnboarded : Boolean(raw.hasOnboarded),
    language: normalizeLanguage(raw.language),
    theme: normalizeTheme(raw.theme),
    volume: clamp(Number(raw.volume) || DEFAULT_SETTINGS.volume, 0, 100),
    bellDuration: clamp(Number(raw.bellDuration) || DEFAULT_SETTINGS.bellDuration, 5, 60),
    vibration: raw.vibration === undefined ? DEFAULT_SETTINGS.vibration : Boolean(raw.vibration),
    notifications: raw.notifications === undefined ? DEFAULT_SETTINGS.notifications : Boolean(raw.notifications),
    weeklyMasterEnabled:
      raw.weeklyMasterEnabled === undefined ? DEFAULT_SETTINGS.weeklyMasterEnabled : Boolean(raw.weeklyMasterEnabled),
    useCustomRingtone:
      raw.useCustomRingtone === undefined ? DEFAULT_SETTINGS.useCustomRingtone : Boolean(raw.useCustomRingtone),
    ringtoneData: typeof raw.ringtoneData === "string" ? raw.ringtoneData : "",
    allowSilentOverride:
      raw.allowSilentOverride === undefined ? DEFAULT_SETTINGS.allowSilentOverride : Boolean(raw.allowSilentOverride),
    visualAlert: raw.visualAlert === undefined ? DEFAULT_SETTINGS.visualAlert : Boolean(raw.visualAlert),
    premiumFx: raw.premiumFx === undefined ? DEFAULT_SETTINGS.premiumFx : Boolean(raw.premiumFx),
    autoPerformanceApplied:
      raw.autoPerformanceApplied === undefined ? DEFAULT_SETTINGS.autoPerformanceApplied : Boolean(raw.autoPerformanceApplied),
    autoClearEnded: Boolean(raw.autoClearEnded)
  };
}

function applySettingsToForm() {
  ui.teacherNameInput.value = state.settings.teacherName;
  ui.languageSelect.value = state.settings.language;
  if (ui.serverApiInput) {
    ui.serverApiInput.value = getSubscriptionApiBaseForSettings();
  }
  ui.volumeRange.value = String(state.settings.volume);
  ui.bellDurationRange.value = String(state.settings.bellDuration);
  if (ui.weeklyMasterToggle) {
    ui.weeklyMasterToggle.checked = Boolean(state.settings.weeklyMasterEnabled);
  }
  if (ui.useCustomRingtoneToggle) {
    ui.useCustomRingtoneToggle.checked = Boolean(state.settings.useCustomRingtone);
  }
  if (ui.overrideSilentToggle) {
    ui.overrideSilentToggle.checked = Boolean(state.settings.allowSilentOverride);
  }
  if (ui.ringtonePreviewAudio) {
    if (state.settings.ringtoneData) {
      ui.ringtonePreviewAudio.src = state.settings.ringtoneData;
    } else {
      ui.ringtonePreviewAudio.removeAttribute("src");
      ui.ringtonePreviewAudio.load();
    }
  }
  ui.vibrationToggle.checked = state.settings.vibration;
  ui.notificationsToggle.checked = state.settings.notifications;
  ui.visualAlertToggle.checked = state.settings.visualAlert;
  ui.premiumFxToggle.checked = state.settings.premiumFx;
  ui.autoClearToggle.checked = state.settings.autoClearEnded;
  setThemeChoice(state.settings.theme);
  setPreviewPhoto(state.settings.teacherPhoto);
  updateRangeLabels();
}

function saveSettingsFromForm(event) {
  event.preventDefault();
  const previousSettings = { ...state.settings };

  if (ui.serverApiInput) {
    const rawServerBase = String(ui.serverApiInput.value || "").trim();
    if (rawServerBase) {
      const safeServerBase = sanitizeApiBase(rawServerBase);
      if (!safeServerBase) {
        setFormMessage(t("msg_server_invalid"), true);
        ui.serverApiInput.focus();
        return;
      }
      setManualSubscriptionApiBase(safeServerBase);
    }
  }

  state.settings = normalizeSettings({
    teacherName: ui.teacherNameInput.value,
    teacherPhoto: ui.teacherPhotoPreview.dataset.photo || "",
    hasOnboarded: true,
    autoPerformanceApplied: state.settings.autoPerformanceApplied,
    language: ui.languageSelect.value,
    theme: getSelectedThemeChoice(),
    volume: Number(ui.volumeRange.value),
    weeklyMasterEnabled: ui.weeklyMasterToggle ? ui.weeklyMasterToggle.checked : state.settings.weeklyMasterEnabled,
    useCustomRingtone: ui.useCustomRingtoneToggle ? ui.useCustomRingtoneToggle.checked : state.settings.useCustomRingtone,
    ringtoneData: state.settings.ringtoneData || "",
    allowSilentOverride: ui.overrideSilentToggle ? ui.overrideSilentToggle.checked : state.settings.allowSilentOverride,
    bellDuration: Number(ui.bellDurationRange.value),
    vibration: ui.vibrationToggle.checked,
    notifications: ui.notificationsToggle.checked,
    visualAlert: ui.visualAlertToggle.checked,
    premiumFx: ui.premiumFxToggle.checked,
    autoClearEnded: ui.autoClearToggle.checked
  });

  const saveResult = saveSettings();
  if (!saveResult.ok) {
    return;
  }

  applyTheme();
  applyPremiumFx();
  applyLanguage();
  updateTeacherProfile();
  queueCurrentUserRegistration();
  updateClock();
  updateLessonFormMode();
  updateStats();
  applySettingsToForm();
  closeSettingsModal();
  const settingsSummary = summarizeSettingsChanges(previousSettings, state.settings);
  if (saveResult.warning === "photo_removed") {
    setFormMessage(t("msg_settings_saved_photo_removed"), true, false);
    showTopToast("Sozlama saqlandi", settingsSummary, "error");
  } else if (
    state.settings.allowSilentOverride &&
    (!window.Capacitor || typeof window.Capacitor.getPlatform !== "function" || window.Capacitor.getPlatform() === "web")
  ) {
    setFormMessage(
      "Sozlama saqlandi. Eslatma: brauzer/PWA rejimida ovozsiz holatni buzib chalish har doim kafolatlanmaydi.",
      false,
      false
    );
    showTopToast("Sozlama saqlandi", settingsSummary, "success");
  } else {
    setFormMessage(t("msg_settings_saved"), false, false);
    showTopToast("Sozlama saqlandi", settingsSummary, "success");
  }
}

async function handleTestServerConnection() {
  if (!ui.serverApiInput) return;

  const rawServerBase = String(ui.serverApiInput.value || "").trim();
  const safeServerBase = rawServerBase ? sanitizeApiBase(rawServerBase) : getActiveSubscriptionApiBase();

  if (!safeServerBase) {
    setFormMessage(t("msg_server_invalid"), true);
    ui.serverApiInput.focus();
    return;
  }

  setFormMessage(t("msg_server_checking"), false);
  const isHealthy = await checkSubscriptionServerHealth(safeServerBase);
  if (!isHealthy) {
    setFormMessage(t("msg_server_failed"), true);
    return;
  }

  setManualSubscriptionApiBase(safeServerBase);
  applySettingsToForm();
  setFormMessage(t("msg_server_ok", { base: safeServerBase }), false);
  flushPendingClientRegistration();
  verifySubscription(true);
}

async function handleSubscriptionModalServerConnect() {
  if (!ui.subscriptionServerApiInput) return;
  const rawValue = String(ui.subscriptionServerApiInput.value || "").trim();
  const safeBase = sanitizeApiBase(rawValue);

  if (!safeBase) {
    ui.subscriptionMeta.textContent = t("msg_server_invalid");
    return;
  }

  ui.subscriptionMeta.textContent = t("msg_server_checking");
  const isHealthy = await checkSubscriptionServerHealth(safeBase);
  if (!isHealthy) {
    ui.subscriptionMeta.textContent = t("msg_server_failed");
    return;
  }

  setManualSubscriptionApiBase(safeBase);
  ui.subscriptionServerApiInput.value = safeBase;
  ui.subscriptionMeta.textContent = `${t("msg_server_ok", { base: safeBase })}`;
  flushPendingClientRegistration();
  verifySubscription(true);
}

async function checkSubscriptionServerHealth(base) {
  const safeBase = sanitizeApiBase(base);
  if (!safeBase) return false;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SUBSCRIPTION_REQUEST_TIMEOUT_MS);
  try {
    const healthResponse = await fetch(`${safeBase}/health`, {
      method: "GET",
      signal: controller.signal
    });
    if (!healthResponse.ok) {
      return false;
    }

    const statusResponse = await fetch(`${safeBase}/api/client/subscription-status?telegramId=probe`, {
      method: "GET",
      signal: controller.signal
    });
    if (!statusResponse.ok) {
      return false;
    }

    const statusJson = await statusResponse.json().catch(() => ({}));
    return Boolean(statusJson && statusJson.ok !== false);
  } catch (error) {
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

function resetSettingsToDefault() {
  state.settings = { ...DEFAULT_SETTINGS, hasOnboarded: true };
  const saveResult = saveSettings();
  if (!saveResult.ok) {
    return;
  }
  applyTheme();
  applyPremiumFx();
  applyLanguage();
  applySettingsToForm();
  updateTeacherProfile();
  updateClock();
  updateLessonFormMode();
  updateStats();
  setFormMessage(t("msg_settings_reset"), false, false);
  showTopToast("Sozlamalar tiklandi", "Barcha qiymatlar standart holatga qaytdi", "info");
}

function maybeShowWelcomeModal() {
  if (state.settings.hasOnboarded && hasActiveAccess()) return;
  openWelcomeModal();
}

function openWelcomeModal() {
  const suggestedName =
    state.settings.teacherName && state.settings.teacherName !== DEFAULT_SETTINGS.teacherName ? state.settings.teacherName : "";

  ui.welcomeNameInput.value = suggestedName;
  if (ui.welcomePasswordInput) {
    ui.welcomePasswordInput.value = "";
  }
  setWelcomeError("");
  if (state.settings.hasOnboarded && !hasActiveAccess() && state.access.codeUsed) {
    setWelcomeError(t("msg_code_expired"));
  }
  ui.welcomeModal.classList.remove("hidden");
  ui.welcomeModal.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    ui.welcomeNameInput.focus();
  }, 10);
}

function closeWelcomeModal() {
  ui.welcomeModal.classList.add("hidden");
  ui.welcomeModal.setAttribute("aria-hidden", "true");
}

function handleWelcomeSubmit(event) {
  event.preventDefault();
  const name = String(ui.welcomeNameInput.value || "").trim().slice(0, 40);
  const password = String((ui.welcomePasswordInput && ui.welcomePasswordInput.value) || "").trim();
  if (!name) {
    setWelcomeError(t("msg_enter_name"));
    ui.welcomeNameInput.focus();
    return;
  }
  if (!password) {
    setWelcomeError(t("msg_enter_password"));
    if (ui.welcomePasswordInput) {
      ui.welcomePasswordInput.focus();
    }
    return;
  }
  const activation = activateAccessByCode(password);
  if (!activation.ok) {
    setWelcomeError(t("msg_wrong_password"));
    if (ui.welcomePasswordInput) {
      ui.welcomePasswordInput.focus();
      ui.welcomePasswordInput.select();
    }
    return;
  }

  const previousOnboarded = Boolean(state.settings.hasOnboarded);
  state.settings.teacherName = name;
  state.settings.hasOnboarded = true;
  const saveResult = saveSettings();
  if (!saveResult.ok) {
    state.settings.hasOnboarded = previousOnboarded;
    setWelcomeError(t("msg_storage_error"));
    return;
  }

  setWelcomeError("");
  updateTeacherProfile();
  applySettingsToForm();
  queueCurrentUserRegistration();
  closeWelcomeModal();
  startSubscriptionGate();
}

function setWelcomeError(message) {
  ui.welcomeError.textContent = message || "";
}

function handleTeacherPhotoPick(event) {
  const file = event.target.files && event.target.files[0];
  if (!file || !file.type.startsWith("image/")) {
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    const data = typeof reader.result === "string" ? reader.result : "";
    if (!data) return;
    const optimized = await optimizeProfilePhotoDataUrl(data);
    setPreviewPhoto(optimized);
    showTopToast("Rasm tanlandi", "Rasm tayyor. Saqlash tugmasini bosing.", "info");
  };
  reader.readAsDataURL(file);
}

function handleRingtonePick(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!String(file.type || "").startsWith("audio/")) {
    setFormMessage("Faqat audio fayl tanlang.", true);
    return;
  }
  if (file.size > MAX_RINGTONE_SIZE_BYTES) {
    setFormMessage("Audio hajmi katta. 2MB dan kichik fayl tanlang.", true);
    if (ui.ringtoneFileInput) {
      ui.ringtoneFileInput.value = "";
    }
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const data = typeof reader.result === "string" ? reader.result : "";
    if (!data) {
      setFormMessage("Audio o'qilmadi.", true);
      return;
    }
    state.settings.ringtoneData = data;
    if (ui.ringtonePreviewAudio) {
      ui.ringtonePreviewAudio.src = data;
      ui.ringtonePreviewAudio.load();
    }
    setFormMessage("Maxsus qo'ng'iroq ovozi yuklandi.", false, false);
    showTopToast("Qo'ng'iroq ovozi", "Yangi audio tanlandi. Sozlamani saqlang.", "info");
  };
  reader.onerror = () => {
    setFormMessage("Audio faylni o'qishda xatolik.", true);
  };
  reader.readAsDataURL(file);
}

function removeTeacherPhoto() {
  ui.teacherPhotoInput.value = "";
  setPreviewPhoto("");
  showTopToast("Rasm olib tashlandi", "O'zgarishni saqlash uchun Saqlash tugmasini bosing.", "info");
}

function setPreviewPhoto(photoDataUrl) {
  const safePhoto = typeof photoDataUrl === "string" ? photoDataUrl : "";
  ui.teacherPhotoPreview.dataset.photo = safePhoto;

  if (!safePhoto) {
    ui.teacherPhotoPreview.removeAttribute("src");
    ui.teacherPhotoPreview.classList.add("hidden");
    ui.teacherPhotoPreviewFallback.classList.remove("hidden");
    ui.teacherPhotoPreviewFallback.textContent = getTeacherInitial();
    return;
  }

  ui.teacherPhotoPreview.src = safePhoto;
  ui.teacherPhotoPreview.classList.remove("hidden");
  ui.teacherPhotoPreviewFallback.classList.add("hidden");
}

function updateTeacherProfile() {
  ui.teacherNameDisplay.textContent = state.settings.teacherName;

  if (!state.settings.teacherPhoto) {
    ui.teacherAvatar.removeAttribute("src");
    ui.teacherAvatar.classList.add("hidden");
    ui.teacherAvatarFallback.classList.remove("hidden");
    ui.teacherAvatarFallback.textContent = getTeacherInitial();
    return;
  }

  ui.teacherAvatar.src = state.settings.teacherPhoto;
  ui.teacherAvatar.classList.remove("hidden");
  ui.teacherAvatarFallback.classList.add("hidden");
}

function getTeacherInitial() {
  const name = (state.settings.teacherName || "U").trim();
  return (name[0] || "U").toUpperCase();
}

function updateRangeLabels() {
  ui.volumeValue.textContent = `${ui.volumeRange.value}%`;
  ui.bellDurationValue.textContent = `${ui.bellDurationRange.value}s`;
}

function setThemeChoice(theme) {
  const normalized = normalizeTheme(theme);
  ui.themeLightBtn.classList.toggle("active", normalized === "light");
  ui.themeDarkBtn.classList.toggle("active", normalized === "dark");
}

function getSelectedThemeChoice() {
  return ui.themeLightBtn.classList.contains("active") ? "light" : "dark";
}

function applyTheme() {
  const theme = normalizeTheme(state.settings.theme);
  document.documentElement.setAttribute("data-theme", theme);
  updateThemeMetaColor(theme);
  animateThemeSwitch();
}

function updateThemeMetaColor(theme) {
  const metaTheme = document.querySelector("meta[name='theme-color']");
  if (!metaTheme) return;
  metaTheme.setAttribute("content", theme === "light" ? "#ffffff" : "#050505");
}

function animateThemeSwitch() {
  if (!document.body) return;
  document.body.classList.remove("theme-shift");
  // Reflow: class qayta qo'llanishi uchun.
  void document.body.offsetWidth;
  document.body.classList.add("theme-shift");
  if (state.themeShiftTimerId) {
    clearTimeout(state.themeShiftTimerId);
  }
  state.themeShiftTimerId = setTimeout(() => {
    document.body.classList.remove("theme-shift");
    state.themeShiftTimerId = null;
  }, 520);
}

function applyPremiumFx() {
  const disablePremium = !state.settings.premiumFx;
  const performanceMode = disablePremium || state.isLowPerformanceDevice;
  document.body.classList.toggle("premium-off", disablePremium);
  document.body.classList.toggle("performance-mode", performanceMode);
}

function handleLanguagePreview() {
  state.settings.language = normalizeLanguage(ui.languageSelect.value);
  applyLanguage();
  updateClock();
  updateLessonFormMode();
}

function applyLanguage() {
  const lang = normalizeLanguage(state.settings.language);
  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    node.textContent = t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    const key = node.getAttribute("data-i18n-placeholder");
    node.setAttribute("placeholder", t(key));
  });

  populateWeekdaySelects();
  updateWeekdayFieldVisibility();
  updateLessonFormMode();
  renderLessons();
  renderWeeklyGrid();
  updateStats();
  renderQuickSchedule();
  updateComfortStatus();
  renderSubscriptionModal();
  updateSubscriptionBadge();
}

function getLocale() {
  return "uz-UZ";
}

function normalizeLanguage(value) {
  return "uz";
}

function normalizeTheme(value) {
  return value === "light" ? "light" : "dark";
}

function t(key, vars) {
  const lang = normalizeLanguage(state.settings.language);
  const dict = I18N[lang] || I18N.uz;
  let value = dict[key] || I18N.uz[key] || key;

  if (vars && typeof vars === "object") {
    Object.keys(vars).forEach((name) => {
      value = value.replaceAll(`{{${name}}}`, String(vars[name]));
    });
  }

  return value;
}

function normalizeWeekday(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return new Date().getDay();
  const day = Math.floor(numeric);
  if (day < 0 || day > 6) return new Date().getDay();
  return day;
}

function getLessonWeekday(lesson) {
  if (lesson && Number.isInteger(lesson.weekday) && lesson.weekday >= 0 && lesson.weekday <= 6) {
    return lesson.weekday;
  }
  if (lesson && isDateKey(lesson.dateKey)) {
    const [year, month, day] = lesson.dateKey.split("-").map(Number);
    return new Date(year, month - 1, day).getDay();
  }
  return new Date().getDay();
}

function isLessonScheduledForDate(lesson, date) {
  const targetDate = date || new Date();
  if (lesson.repeatWeekly) {
    if (!state.settings.weeklyMasterEnabled) return false;
    return getLessonWeekday(lesson) === targetDate.getDay();
  }
  return lesson.dateKey === getDateKey(targetDate);
}

function hasStartRungForDate(lesson, dateKey) {
  if (lesson.repeatWeekly) {
    return lesson.lastStartRingDateKey === dateKey;
  }
  return Boolean(lesson.hasStartRung);
}

function hasEndRungForDate(lesson, dateKey) {
  if (lesson.repeatWeekly) {
    return lesson.lastEndRingDateKey === dateKey;
  }
  return Boolean(lesson.hasEndRung);
}

function markStartRungForDate(lesson, dateKey) {
  if (lesson.repeatWeekly) {
    lesson.lastStartRingDateKey = dateKey;
  } else {
    lesson.hasStartRung = true;
  }
}

function markEndRungForDate(lesson, dateKey) {
  if (lesson.repeatWeekly) {
    lesson.lastEndRingDateKey = dateKey;
  } else {
    lesson.hasEndRung = true;
  }
}

function getWeekdayLabel(day, type) {
  const normalized = normalizeWeekday(day);
  if (type === "short") {
    return WEEKDAY_LABELS_UZ_SHORT[normalized] || WEEKDAY_LABELS_UZ_SHORT[0];
  }
  return WEEKDAY_LABELS_UZ_LONG[normalized] || WEEKDAY_LABELS_UZ_LONG[0];
}

function formatClockTime(date, withSeconds) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  if (!withSeconds) {
    return `${hours}:${minutes}`;
  }
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function formatLongDateUz(date) {
  const weekday = getWeekdayLabel(date.getDay(), "long");
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTH_LABELS_UZ_LONG[date.getMonth()] || "";
  const year = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

function formatShortDateUz(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTH_LABELS_UZ_SHORT[date.getMonth()] || "";
  return `${day} ${month}`;
}

function populateWeekdaySelects() {
  const selects = [ui.weekdaySelect, ui.quickAddWeekdaySelect].filter(Boolean);
  if (selects.length === 0) return;
  const nowDay = new Date().getDay();
  const order = [1, 2, 3, 4, 5, 6, 0];

  selects.forEach((select) => {
    const previous = normalizeWeekday(select.value === "" ? nowDay : select.value);
    select.innerHTML = "";
    order.forEach((day) => {
      const option = document.createElement("option");
      option.value = String(day);
      option.textContent = getWeekdayLabel(day, "long");
      select.appendChild(option);
    });
    select.value = String(previous);
  });
}

function normalizeTime(value) {
  if (typeof value !== "string") return "";
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return "";

  const hours = Math.max(0, Math.min(23, Number(match[1])));
  const minutes = Math.max(0, Math.min(59, Number(match[2])));
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function timeToMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToClock(totalMinutes) {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Number(totalMinutes) || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return formatShortDateUz(date);
}

function isDateKey(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `lesson-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isStorageQuotaError(error) {
  if (!error) return false;
  if (typeof error.code === "number" && (error.code === 22 || error.code === 1014)) return true;
  if (typeof error.name === "string" && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
    return true;
  }
  return false;
}

function isStorageAvailable() {
  try {
    const key = "__ustoz_storage_test__";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    return false;
  }
}

function optimizeProfilePhotoDataUrl(dataUrl) {
  return new Promise((resolve) => {
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      resolve("");
      return;
    }

    const image = new Image();
    image.onload = () => {
      const sourceWidth = Math.max(1, image.naturalWidth || image.width);
      const sourceHeight = Math.max(1, image.naturalHeight || image.height);
      const maxSide = Math.max(sourceWidth, sourceHeight);
      const scale = maxSide > MAX_PROFILE_PHOTO_SIDE ? MAX_PROFILE_PHOTO_SIDE / maxSide : 1;
      const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
      const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const context = canvas.getContext("2d");
      if (!context) {
        resolve(dataUrl);
        return;
      }

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, targetWidth, targetHeight);

      let compressed = "";
      try {
        compressed = canvas.toDataURL("image/jpeg", PROFILE_PHOTO_QUALITY);
      } catch (error) {}

      if (!compressed) {
        resolve(dataUrl);
        return;
      }

      resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
    };

    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

function resolveSubscriptionApiBase() {
  let fromWindow = "";
  let fromStorage = "";
  let fromLastGood = "";
  let fromQuery = "";
  let fromOrigin = "";
  let fromFallback = "";
  let fromFallbackList = [];

  try {
    if (typeof window !== "undefined") {
      // Backward compatibility: old typo (__USTOZ_API_BASE__) and current key (__USTOZ_API_BASE).
      fromWindow = String(window.__USTOZ_API_BASE || window.__USTOZ_API_BASE__ || "").trim();
      fromFallback = String(window.__USTOZ_FALLBACK_API || "").trim();
      fromFallbackList = getFallbackApiList(window.__USTOZ_FALLBACK_API_LIST);
    }
  } catch (error) {}

  try {
    fromStorage = localStorage.getItem(SUBSCRIPTION_API_STORAGE_KEY) || "";
    fromLastGood = localStorage.getItem(SUBSCRIPTION_API_LAST_GOOD_KEY) || "";
  } catch (error) {}

  try {
    if (typeof location !== "undefined") {
      const searchParams = new URLSearchParams(String(location.search || ""));
      fromQuery = String(searchParams.get("api") || "").trim();
      if (location.protocol === "http:" || location.protocol === "https:") {
        fromOrigin = String(location.origin || "").trim();
      }
    }
  } catch (error) {}

  const selected =
    fromQuery || fromWindow || fromStorage || fromLastGood || fromOrigin || fromFallback || fromFallbackList[0] || "";
  const sanitized = sanitizeApiBase(selected);
  if (!sanitized) return "";
  if (isLoopbackBase(sanitized) && !isLocalRuntime()) {
    const fallbackCandidates = [fromStorage, fromLastGood, fromFallback, ...fromFallbackList, fromWindow, fromQuery, fromOrigin];
    for (const candidate of fallbackCandidates) {
      const safeFallback = sanitizeApiBase(candidate);
      if (safeFallback && !isLoopbackBase(safeFallback)) {
        return safeFallback;
      }
    }
    return "";
  }
  return sanitized;
}

function sanitizeApiBase(value) {
  let base = String(value || "").trim().replace(/\/+$/, "");
  if (!base) return "";
  if (!base.includes("://") && /^[a-z0-9.-]+:\d+$/i.test(base)) {
    base = `http://${base}`;
  } else if (!base.includes("://") && /^[a-z0-9.-]+$/i.test(base)) {
    // UX shortcut: allow plain IP/hostname and assume backend default port.
    base = `http://${base}:8787`;
  }

  try {
    const parsed = new URL(base);
    const protocol = String(parsed.protocol || "").toLowerCase();
    if (protocol !== "http:" && protocol !== "https:") {
      return "";
    }
    base = `${parsed.protocol}//${parsed.host}${parsed.pathname || ""}`;
  } catch (error) {
    return "";
  }

  if (base.endsWith("/api")) {
    base = base.slice(0, -4);
  }
  return base.replace(/\/+$/, "");
}

function isLoopbackBase(base) {
  try {
    const parsed = new URL(base);
    const host = String(parsed.hostname || "").toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch (error) {
    return false;
  }
}

function isCapacitorNativeRuntime() {
  try {
    if (typeof window === "undefined" || !window.Capacitor) return false;
    const cap = window.Capacitor;
    if (typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) {
      return true;
    }
    if (typeof cap.getPlatform === "function") {
      const platform = String(cap.getPlatform() || "").toLowerCase();
      return platform === "android" || platform === "ios";
    }
    return false;
  } catch (error) {
    return false;
  }
}

function isLocalRuntime() {
  try {
    if (typeof location === "undefined") return false;
    if (isCapacitorNativeRuntime()) return false;
    const protocol = String(location.protocol || "");
    const host = String(location.hostname || "").toLowerCase();
    if (protocol === "file:") return false;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch (error) {
    return false;
  }
}

function getActiveSubscriptionApiBase() {
  const current = sanitizeApiBase(activeSubscriptionApiBase || "");
  return current || resolveSubscriptionApiBase();
}

function getSubscriptionApiBaseForSettings() {
  const manual = readStoredSubscriptionApiBase();
  if (manual) return manual;
  return getActiveSubscriptionApiBase();
}

function setManualSubscriptionApiBase(base) {
  const safeBase = sanitizeApiBase(base);
  if (!safeBase) return;

  activeSubscriptionApiBase = safeBase;
  try {
    localStorage.setItem(SUBSCRIPTION_API_STORAGE_KEY, safeBase);
    localStorage.setItem(SUBSCRIPTION_API_LAST_GOOD_KEY, safeBase);
  } catch (error) {}

  try {
    if (typeof window !== "undefined") {
      window.__USTOZ_API_BASE = safeBase;
    }
  } catch (error) {}
}

function setActiveSubscriptionApiBase(base) {
  const safeBase = sanitizeApiBase(base);
  if (!safeBase) return;

  activeSubscriptionApiBase = safeBase;
  try {
    localStorage.setItem(SUBSCRIPTION_API_LAST_GOOD_KEY, safeBase);
    const existing = sanitizeApiBase(localStorage.getItem(SUBSCRIPTION_API_STORAGE_KEY) || "");
    if (!existing || isLoopbackBase(existing)) {
      localStorage.setItem(SUBSCRIPTION_API_STORAGE_KEY, safeBase);
    }
  } catch (error) {}

  try {
    if (typeof window !== "undefined") {
      window.__USTOZ_API_BASE = safeBase;
    }
  } catch (error) {}
}

function readStoredSubscriptionApiBase() {
  try {
    return sanitizeApiBase(localStorage.getItem(SUBSCRIPTION_API_STORAGE_KEY) || "");
  } catch (error) {
    return "";
  }
}

function getSubscriptionApiCandidates() {
  const rawCandidates = [];

  try {
    if (typeof location !== "undefined") {
      const searchParams = new URLSearchParams(String(location.search || ""));
      rawCandidates.push(String(searchParams.get("api") || "").trim());
      if (location.protocol === "http:" || location.protocol === "https:") {
        rawCandidates.push(String(location.origin || "").trim());
        const host = String(location.hostname || "").trim();
        if (host) {
          const protocol = location.protocol === "https:" ? "https" : "http";
          rawCandidates.push(`${protocol}://${host}:8787`);
        }
      }
    }
  } catch (error) {}

  try {
    rawCandidates.push(String(activeSubscriptionApiBase || "").trim());
  } catch (error) {}

  try {
    if (typeof window !== "undefined") {
      rawCandidates.push(String(window.__USTOZ_API_BASE || window.__USTOZ_API_BASE__ || "").trim());
      rawCandidates.push(String(window.__USTOZ_FALLBACK_API || "").trim());
      rawCandidates.push(...getFallbackApiList(window.__USTOZ_FALLBACK_API_LIST));
    }
  } catch (error) {}

  try {
    rawCandidates.push(String(localStorage.getItem(SUBSCRIPTION_API_STORAGE_KEY) || "").trim());
    rawCandidates.push(String(localStorage.getItem(SUBSCRIPTION_API_LAST_GOOD_KEY) || "").trim());
  } catch (error) {}

  const list = [];
  rawCandidates.forEach((raw) => addUniqueApiCandidate(list, raw));

  const filtered = isLocalRuntime() ? list : list.filter((item) => !isLoopbackBase(item));
  return filtered.slice(0, 12);
}

function addUniqueApiCandidate(list, rawValue) {
  const safeBase = sanitizeApiBase(rawValue);
  if (!safeBase) return;
  pushApiCandidate(list, safeBase);

  // HTTPS sahifada HTTP API bloklanmasligi uchun avtomatik HTTPS variant ham tekshiriladi.
  if (shouldPreferHttpsApi() && safeBase.startsWith("http://")) {
    const upgraded = `https://${safeBase.slice("http://".length)}`;
    const safeUpgraded = sanitizeApiBase(upgraded);
    if (safeUpgraded) {
      pushApiCandidate(list, safeUpgraded);
    }
  }
}

function pushApiCandidate(list, base) {
  if (!Array.isArray(list)) return;
  const safeBase = sanitizeApiBase(base);
  if (!safeBase) return;
  if (list.includes(safeBase)) return;
  list.push(safeBase);
}

function shouldPreferHttpsApi() {
  try {
    if (typeof location === "undefined") return false;
    return String(location.protocol || "").toLowerCase() === "https:";
  } catch (error) {
    return false;
  }
}

function getFallbackApiList(rawValue) {
  if (Array.isArray(rawValue)) {
    return rawValue.map((item) => String(item || "").trim()).filter(Boolean);
  }

  const text = String(rawValue || "").trim();
  if (!text) return [];
  return text
    .split(/[,;\s]+/)
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

