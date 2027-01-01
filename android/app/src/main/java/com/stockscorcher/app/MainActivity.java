package com.stockscorcher.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.TimePickerDialog;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.MediaStore;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.text.Editable;
import android.text.TextWatcher;
import android.animation.ValueAnimator;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.util.Base64;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.animation.DecelerateInterpolator;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.Window;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupWindow;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Space;
import android.widget.TextView;
import android.widget.Toast;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.appcompat.app.AlertDialog;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.app.NotificationCompat;
import androidx.appcompat.app.AppCompatActivity;

import com.razorpay.Checkout;
import com.razorpay.PaymentData;
import com.razorpay.PaymentResultWithDataListener;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileWriter;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import java.io.InputStream;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Stock Scorcher — fresh native Android app (2027 redesign).
 * Bottom navigation: Home / Courses / Free Classes / Profile.
 * Education only: no tips, no buy/sell calls, no return promises.
 * Account, purchase and membership records sync with the website
 * through ApiClient (Firebase Auth + Firestore + backend + Razorpay).
 */
public class MainActivity extends AppCompatActivity implements PaymentResultWithDataListener {

    // ---------- Design system (light professional default + dark mode) ----------
    private static final int NAVY     = Color.rgb(15, 30, 61);
    private static int BG, CARD, CARD_2, STROKE, TEXT, MUTED, NAV_BG;
    private static final int GOLD     = Color.rgb(245, 176, 11);
    private static final int GOLD_D   = Color.rgb(194, 120, 3);
    private static final int GREEN    = Color.rgb(5, 150, 105);
    private static final int RED      = Color.rgb(220, 38, 38);
    private boolean darkMode = false;
    private void applyPalette() {
        if (darkMode) {
            BG = Color.rgb(8, 12, 24); CARD = Color.rgb(18, 24, 42); CARD_2 = Color.rgb(26, 34, 56);
            STROKE = Color.rgb(44, 54, 82); TEXT = Color.rgb(244, 246, 252); MUTED = Color.rgb(160, 170, 192);
            NAV_BG = Color.rgb(13, 18, 34);
        } else {
            BG = Color.rgb(246, 247, 251); CARD = Color.WHITE; CARD_2 = Color.rgb(238, 242, 255);
            STROKE = Color.rgb(226, 232, 240); TEXT = NAVY; MUTED = Color.rgb(100, 116, 139);
            NAV_BG = Color.WHITE;
        }
    }
    private void toggleTheme() {
        darkMode = !darkMode;
        getSharedPreferences("learning", MODE_PRIVATE).edit().putBoolean("dark_mode", darkMode).apply();
        applyPalette();
        getWindow().setStatusBarColor(BG); getWindow().setNavigationBarColor(BG);
        toast(darkMode ? "Dark mode on 🌙" : "Light mode on ☀");
        if (api.isLoggedIn()) navigate(currentScreen.isEmpty() ? "Home" : currentScreen, false);
        else showAuth();
    }

    // ---------- Hindi / English (basic) ----------
    private boolean hindiMode = true;
    private String t(String hi, String en) { return hindiMode ? hi : en; }
    private void toggleLanguage() {
        hindiMode = !hindiMode;
        getSharedPreferences("learning", MODE_PRIVATE).edit().putBoolean("language_hi", hindiMode).apply();
        toast(hindiMode ? "Bhasha: Hindi" : "Language: English");
        if (api != null && api.isLoggedIn()) navigate(currentScreen.isEmpty() ? "Home" : currentScreen, false);
        else showAuth();
    }

    // ---------- In-app update ----------
    // Keep in sync with android/app/build.gradle (versionCode 4 / versionName 2.2).
    private static final int APP_VERSION_CODE = 4;
    private static final String APP_VERSION_NAME = "2.2";
    private static final String UPDATE_URL = "https://stockscorcher.com/app-version.json";
    private boolean updateChecked = false, updateChecking = false, updateAvailable = false;
    private String updateVersion = "", updateApkUrl = "", updateNotes = "";
    private void checkForUpdate(boolean manual) {
        if (updateChecking) { if (manual) toast(t("Update check ho raha hai…", "Checking for update…")); return; }
        updateChecking = true;
        run(() -> {
            boolean found = false; String ver = "", apk = "", notes = "", err = null;
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(UPDATE_URL).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000);
                c.setRequestProperty("Accept", "application/json");
                if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line; while ((line = br.readLine()) != null) sb.append(line);
                }
                JSONObject o = new JSONObject(sb.toString());
                int code = o.optInt("versionCode", 0);
                ver = o.optString("versionName", o.optString("version", ""));
                apk = o.optString("apkUrl", o.optString("downloadUrl", ""));
                notes = o.optString("notes", o.optString("message", ""));
                found = code > APP_VERSION_CODE && !apk.isEmpty();
            } catch (Exception e) { err = e.getMessage(); }
            finally { if (c != null) c.disconnect(); }
            final boolean f = found; final String v = ver, a = apk, n = notes, e2 = err;
            runUi(() -> {
                updateChecking = false; updateChecked = true;
                updateAvailable = f; updateVersion = v; updateApkUrl = a; updateNotes = n;
                if (manual) {
                    if (f) showUpdateDialog();
                    else if (e2 != null) message(t("Update check nahi hua", "Update check failed"),
                            t("Internet check karke phir try karo.", "Check your internet and try again."));
                    else message(t("App up to date hai ✓", "App is up to date ✓"),
                            t("Tum latest version (" + APP_VERSION_NAME + ") use kar rahe ho.",
                              "You are using the latest version (" + APP_VERSION_NAME + ")."));
                } else if (f && "Home".equals(currentScreen)) {
                    showHome(); // banner dikhao; updateChecked=true hai, loop nahi hoga
                }
            });
        });
    }
    private void showUpdateDialog() {
        String msg = t("Naya version " + updateVersion + " aa gaya hai. Abhi wala: " + APP_VERSION_NAME + ".",
                       "New version " + updateVersion + " is available. Current: " + APP_VERSION_NAME + ".");
        if (!updateNotes.isEmpty()) msg += "\n\n" + updateNotes;
        new AlertDialog.Builder(this)
                .setTitle(t("⬆ App Update Available", "⬆ App Update Available"))
                .setMessage(msg)
                .setPositiveButton(t("Download Karo", "Download"), (d, w) -> openUrl(updateApkUrl))
                .setNegativeButton(t("Baad Me", "Later"), null)
                .show();
    }
    private View updateBanner() {
        LinearLayout c = card();
        c.setBackground(glassBg(24, darkMode ? Color.rgb(42,32,8) : Color.rgb(255,247,224), GOLD));
        c.addView(bold(t("⬆ Naya App Update — v" + updateVersion, "⬆ New App Update — v" + updateVersion), 16, TEXT));
        c.addView(space(4));
        c.addView(txt(updateNotes.isEmpty()
                ? t("Latest version download karo, purana app apne aap badal jayega.",
                    "Download the latest version; it will replace the old app.")
                : updateNotes, 13, MUTED));
        c.addView(space(12));
        Button dl = primaryBtn(t("Update Download Karo  →", "Download Update  →"));
        dl.setOnClickListener(v -> openUrl(updateApkUrl));
        c.addView(dl, new LinearLayout.LayoutParams(-1, dp(50)));
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.addView(c); wrap.addView(space(16));
        return wrap;
    }

    private static final String SITE = "https://www.stockscorcher.com";
    private static final String FREE_URL = SITE + "/free-classes";
    private static final String DASH_URL = SITE + "/dashboard";
    private static final String FORM_URL = "https://forms.gle/reqhq4qwZVDGgxmU7";
    private static final String WHATSAPP_URL = "https://wa.me/917568216451";

    private ApiClient api;
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private FrameLayout root;
    private FrameLayout content;
    private String tab = "Home";
    private String currentScreen = "";
    private final java.util.ArrayDeque<String> backStack = new java.util.ArrayDeque<>();
    private String selectedCategory = "Sab";
    private String searchQuery = "";
    private boolean authSignup = false;
    private String watchTitle = "", watchUrl = "", articleTitle = "", articleHtml = "";
    private int quizIndex = 0, quizScore = 0; private boolean quizAnswered = false;
    private long lastBack = 0L;
    private static final int REQ_PHOTO = 4101;
    private String pendingPhoto = null;      // compressed data URL picked in Settings
    private ImageView settingsPhoto = null;  // preview to refresh after picking

    private String pendingType, pendingId, pendingName;
    private String paperPrefill = "", glossaryQuery = "";
    private int glossaryLimit = 15;
    private int pendingPrice;

    private static class Course {
        final String id, name, desc, badge, meta, category, level; final int price, image, lessons;
        Course(String id, String n, String d, int p, String b, String m, int im, String cat, String lvl, int les) {
            this.id = id; name = n; desc = d; price = p; badge = b; meta = m; image = im; category = cat; level = lvl; lessons = les;
        }
    }
    private static class Plan {
        final String name, desc, badge, per; final int price, image;
        Plan(String n, String d, int p, String b, String per, int im) {
            name = n; desc = d; price = p; badge = b; this.per = per; image = im;
        }
    }

    private final Course[] courses = {
            new Course("basic", "Trading PDF & Cheat Sheets",
                    "Price-action notes, chart patterns aur risk-management guides — padhkar seekhne ke liye.",
                    999, "NOTES", "PDF • Hindi + English", R.drawable.thumb_basic, "Notes", "Beginner", 12),
            new Course("premium", "Stock Scorcher Masterclass",
                    "21-Day structured curriculum, recorded lessons ke saath. Basics se risk management tak, step by step.",
                    6999, "MOST POPULAR", "21 Modules • Recorded Lessons", R.drawable.thumb_masterclass, "Chart", "Beginner to Intermediate", 21),
            new Course("pro-mentorship", "Pro Mentorship & Execution",
                    "Guided learning, live doubt sessions aur structured practice ke saath.",
                    9999, "GUIDED", "Mentorship • Live Doubt Sessions", R.drawable.thumb_mentorship, "Risk", "Intermediate", 21)
    };
    private final Plan[] plans = {
            new Plan("Monthly", "Learning tools, calculators aur practice features.", 999,
                    "MOST POPULAR", "/ month", R.drawable.thumb_monthly),
            new Plan("Yearly", "Poore saal ke liye membership access, serious learners ke liye.", 9999,
                    "BEST VALUE", "/ year", R.drawable.thumb_yearly)
    };

    // ---------- Lifecycle ----------
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        darkMode = getSharedPreferences("learning", MODE_PRIVATE).getBoolean("dark_mode", false);
        hindiMode = getSharedPreferences("learning", MODE_PRIVATE).getBoolean("language_hi", true);
        fontScale = getSharedPreferences("learning", MODE_PRIVATE).getFloat("font_scale", 1f);
        applyPalette();
        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);
        api = new ApiClient(this);
        Checkout.preload(getApplicationContext());
        if (prefs().getBoolean("reminder_enabled", false)) scheduleReminder(this);
        showSplash();
        checkForUpdate(false); // silent; banner Home par dikhega agar naya version ho
    }

    @Override public void onBackPressed() {
        if (!api.isLoggedIn()) { super.onBackPressed(); return; }
        // Back = previous screen; app exits only from Home (double-back).
        if (!backStack.isEmpty()) { navigate(backStack.pop(), false); return; }
        if (!"Home".equals(currentScreen)) { navigate("Home", false); return; }
        long now = System.currentTimeMillis();
        if (now - lastBack < 1800L) super.onBackPressed();
        else { lastBack = now; Toast.makeText(this, "Band karne ke liye phir back dabao", Toast.LENGTH_SHORT).show(); }
    }
    private void navigate(String screen, boolean push) {
        if (push && !currentScreen.isEmpty() && !currentScreen.equals(screen)) backStack.push(currentScreen);
        currentScreen = screen;
        if ("Courses".equals(screen)) showCourses();
        else if ("Free".equals(screen)) showFree();
        else if ("Profile".equals(screen)) showProfile();
        else if ("My Learning".equals(screen)) showMyLearningScreen();
        else if ("Blog".equals(screen)) showBlogScreen();
        else if ("Quiz".equals(screen)) showQuiz();
        else if ("Notes".equals(screen)) showNotes();
        else if ("Watch".equals(screen)) showWatch();
        else if ("Article".equals(screen)) showArticle();
        else if ("Calculators".equals(screen)) showCalculators();
        else if ("Form".equals(screen)) showForm();
        else if ("Settings".equals(screen)) showSettings();
        else if ("Refer".equals(screen)) showReferScreen();
        else if ("Certificate".equals(screen)) showCertificate();
        else if ("Live".equals(screen)) showLiveScreen();
        else if ("Doubt".equals(screen)) showDoubtScreen();
        else if ("DailyQuestion".equals(screen)) showDailyQuestionScreen();
        else if ("PaperTrading".equals(screen)) showPaperTradingScreen();
        else if ("Watchlist".equals(screen)) showWatchlistScreen();
        else if ("Glossary".equals(screen)) showGlossaryScreen();
        else if ("Journal".equals(screen)) showJournalScreen();
        else if ("Holidays".equals(screen)) showHolidaysScreen();
        else if ("Welcome".equals(screen)) showWelcomeScreen();
        else if ("Community".equals(screen)) showCommunityScreen();
        else if ("IpoLearn".equals(screen) || "MfLearn".equals(screen) || "OptionsLearn".equals(screen)
                || "IndicatorsLearn".equals(screen) || "FundamentalsLearn".equals(screen)) showEduScreen(screen);
        else showHome();
    }

    // Edge-to-edge (targetSdk 36): pad root by status/nav bar insets so
    // header sits below the status bar and bottom nav above system nav.
    private void applySystemInsets(View v) {
        ViewCompat.setOnApplyWindowInsetsListener(v, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });
        ViewCompat.requestApplyInsets(v);
    }

    // ---------- Shell: header + content + floating bottom nav ----------
    private void shell(String active) {
        tab = active;
        root = new FrameLayout(this);
        root.setBackground(ambientBg());
        setContentView(root);
        applySystemInsets(root);
        GlowView glow = new GlowView(this);
        root.addView(glow, new FrameLayout.LayoutParams(-1, dp(420), Gravity.TOP));

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        root.addView(col, new FrameLayout.LayoutParams(-1, -1));

        // Header
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(20), dp(10), dp(20), dp(6));
        header.setBackgroundColor(CARD); header.setElevation(dp(4));
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.stock_scorcher_logo);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        header.addView(logo, new LinearLayout.LayoutParams(dp(42), dp(42)));
        LinearLayout brand = new LinearLayout(this);
        brand.setOrientation(LinearLayout.VERTICAL);
        brand.setPadding(dp(10), 0, 0, 0);
        brand.addView(bold("Stock Scorcher", 17, TEXT));
        brand.addView(txt("Learn • Analyze • Grow", 11, MUTED));
        header.addView(brand, new LinearLayout.LayoutParams(0, -2, 1));
        TextView shareBtn = txt("⤴", 17, TEXT);
        shareBtn.setGravity(Gravity.CENTER); shareBtn.setBackground(round(CARD_2, 20));
        shareBtn.setOnClickListener(v -> shareApp());
        LinearLayout.LayoutParams sbLp = new LinearLayout.LayoutParams(dp(40), dp(40)); sbLp.setMargins(0, 0, dp(10), 0);
        header.addView(shareBtn, sbLp);
        TextView themeBtn = txt(darkMode ? "☀" : "🌙", 17, TEXT);
        themeBtn.setGravity(Gravity.CENTER); themeBtn.setBackground(round(CARD_2, 20));
        themeBtn.setOnClickListener(v -> toggleTheme());
        LinearLayout.LayoutParams tbLp = new LinearLayout.LayoutParams(dp(40), dp(40)); tbLp.setMargins(0, 0, dp(10), 0);
        header.addView(themeBtn, tbLp);
        View avatar = avatarView(40, 14);
        avatar.setOnClickListener(v -> showTab("Profile"));
        header.addView(avatar, new LinearLayout.LayoutParams(dp(40), dp(40)));
        col.addView(header, new LinearLayout.LayoutParams(-1, dp(64)));

        content = new FrameLayout(this);
        col.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));

        root.addView(bottomNav(active));
    }

    private View bottomNav(String active) {
        String[] labels = {"Home", "Courses", "Free", "Profile"};
        String[] icons = {"⌂", "▦", "▶", "●"};
        LinearLayout nav = new LinearLayout(this);
        nav.setOrientation(LinearLayout.HORIZONTAL);
        nav.setGravity(Gravity.CENTER);
        nav.setPadding(dp(8), dp(8), dp(8), dp(8));
        nav.setBackground(glassBg(28, NAV_BG, STROKE));
        nav.setElevation(dp(18));
        for (int i = 0; i < labels.length; i++) {
            final String label = labels[i];
            boolean sel = label.equals(active);
            LinearLayout item = new LinearLayout(this);
            item.setOrientation(LinearLayout.VERTICAL);
            item.setGravity(Gravity.CENTER);
            if (sel) { item.setBackground(goldGradient(22)); item.setElevation(dp(8)); }
            TextView ic = txt(icons[i], 17, sel ? Color.BLACK : MUTED);
            ic.setGravity(Gravity.CENTER);
            String disp = "Free".equals(label) ? t("Free", "Free")
                    : "Courses".equals(label) ? t("Courses", "Courses")
                    : "Profile".equals(label) ? t("Profile", "Profile") : t("Home", "Home");
            TextView tx = txt(disp, 10.5f, sel ? Color.BLACK : MUTED);
            tx.setGravity(Gravity.CENTER);
            tx.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            item.addView(ic, new LinearLayout.LayoutParams(-1, dp(24)));
            item.addView(tx, new LinearLayout.LayoutParams(-1, dp(16)));
            item.setOnClickListener(v -> showTab(label));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(52), 1);
            if (i > 0) lp.setMargins(dp(4), 0, 0, 0);
            nav.addView(item, lp);
        }
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, dp(70), Gravity.BOTTOM);
        lp.setMargins(dp(16), 0, dp(16), dp(14));
        nav.setLayoutParams(lp);
        return nav;
    }

    private void showTab(String name) { navigate(name, true); }

    // ---------- HOME ----------
private void showHome() {
        shell("Home");
        LinearLayout p = page();
        LinearLayout greet = hRow(); greet.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout gt = new LinearLayout(this); gt.setOrientation(LinearLayout.VERTICAL);
        gt.addView(eyebrow(t("NAMASTE 🙏  •  SEEKHNA SHURU KARO", "HELLO 🙏  •  START LEARNING")));
        gt.addView(bold(t("Namaste, ", "Hello, ") + firstName(), 27, TEXT));
        greet.addView(gt, new LinearLayout.LayoutParams(0,-2,1));
        greet.addView(streakChip());
        p.addView(greet);
        p.addView(space(14));
        if (updateAvailable) p.addView(updateBanner());
        if (!onboardingDone()) p.addView(welcomeCard());
        p.addView(searchBar());
        p.addView(space(14));
        p.addView(categoryChips());
        p.addView(space(18));
        p.addView(continueLearningCard());
        p.addView(space(16));
        p.addView(dailyQuestionCard());
        p.addView(space(16));
        p.addView(liveClassPreviewCard());
        p.addView(space(22));
        p.addView(sectionHead(t("Meri Learning", "My Learning"), t("Sab dekho", "See all"), this::showMyLearning));
        p.addView(space(10));
        HorizontalScrollView slider = new HorizontalScrollView(this);
        slider.setHorizontalScrollBarEnabled(false); slider.setClipToPadding(false);
        LinearLayout cards = new LinearLayout(this); cards.setOrientation(LinearLayout.HORIZONTAL);
        cards.setPadding(0, dp(2), dp(16), dp(10));
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(dp(300), -2); flp.setMargins(0,0,dp(12),0);
        cards.addView(freeCourseCard(), flp);
        for (Course c : courses) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(300), -2); lp.setMargins(0,0,dp(12),0);
            cards.addView(courseCard(c, true), lp);
        }
        slider.addView(cards); p.addView(slider);
        p.addView(space(16));
        // Hero free banner
        FrameLayout heroWrap = new FrameLayout(this);
        LinearLayout hero = gradientCard(); hero.setPadding(dp(22),dp(22),dp(22),dp(20));
        hero.addView(chip("✦  FREE • DAY 1-3 CLASSES", Color.BLACK, GOLD)); hero.addView(space(12));
        hero.addView(bold("Stock Market\nshuru se seekho", 32, Color.WHITE)); hero.addView(space(8));
        hero.addView(txt("3 din ki free classes — basics, chart aur risk, asaan Hindi me. Koi tip nahi, sirf education.",13.5f,Color.rgb(215,219,232)));
        hero.addView(space(16));
        Button heroBtn = primaryBtn("Free Classes Shuru Karo  →"); heroBtn.setOnClickListener(v->showTab("Free"));
        hero.addView(heroBtn,new LinearLayout.LayoutParams(-1,dp(54)));
        heroWrap.addView(hero,new FrameLayout.LayoutParams(-1,-2));
        ChartView chart=new ChartView(this); chart.setAlpha(0.32f);
        FrameLayout.LayoutParams chartLp=new FrameLayout.LayoutParams(-1,dp(140),Gravity.BOTTOM);
        chartLp.setMargins(dp(6),0,dp(6),dp(64)); heroWrap.addView(chart,chartLp);
        p.addView(heroWrap); p.addView(space(14)); p.addView(statsRow()); p.addView(space(22));
        p.addView(sectionHead(t("Popular Courses", "Popular Courses"), t("Sab dekho", "See all"), ()->showTab("Courses"))); p.addView(space(10));
        for (Course c: courses) { p.addView(courseCard(c,false)); p.addView(space(14)); }
        p.addView(space(8)); p.addView(instructorCard()); p.addView(space(20));
        p.addView(dailyLessonCard()); p.addView(space(22));
        p.addView(sectionHead(t("Tumhara Learning Path", "Your Learning Path"), null, null)); p.addView(space(10)); p.addView(learningPath()); p.addView(space(22));
        LinearLayout row1=hRow();
        row1.addView(quickCard("✎","Revision Quiz","Har Day ke baad",()->navigate("Quiz",true)),halfLp(false));
        row1.addView(quickCard("☰","Blog","Roz ke articles",this::showBlog),halfLp(true));
        p.addView(row1); p.addView(space(12));
        LinearLayout row2=hRow();
        row2.addView(quickCard("📈","Paper Trading","Bina paisa practice",()->navigate("PaperTrading",true)),halfLp(false));
        row2.addView(quickCard("★","Watchlist","Apne shares track karo",()->navigate("Watchlist",true)),halfLp(true));
        p.addView(row2); p.addView(space(12));
        LinearLayout row3=hRow();
        row3.addView(quickCard("📖","Glossary","Shabdon ke matlab",()->navigate("Glossary",true)),halfLp(false));
        row3.addView(quickCard("?","Doubt Poochho","Sawal bhejo",()->navigate("Doubt",true)),halfLp(true));
        p.addView(row3); p.addView(space(12));
        LinearLayout row4=hRow();
        row4.addView(quickCard("📓","Trading Journal","Wajah aur seekh likho",()->navigate("Journal",true)),halfLp(false));
        row4.addView(quickCard("🗓","Market Holidays","2027 ki chhuttiyan",()->navigate("Holidays",true)),halfLp(true));
        p.addView(row4); p.addView(space(12));
        LinearLayout row5=hRow();
        row5.addView(quickCard("🤝","Community","Family se judo",()->navigate("Community",true)),halfLp(false));
        row5.addView(quickCard("∑","Calculators","Brokerage, CAGR, risk",()->navigate("Calculators",true)),halfLp(true));
        p.addView(row5); p.addView(space(18));
        TextView foot=txt("Educational content only, not financial advice.\nNo tips • No return promises",11,MUTED);
        foot.setGravity(Gravity.CENTER); foot.setLineSpacing(dp(3),1f); p.addView(foot);
        content.addView(scroll(p)); animatePage(p);
    }

    private View searchBar() {
        LinearLayout row=hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(6),dp(6),dp(6),dp(6)); row.setBackground(roundStroke(CARD,20,STROKE)); row.setElevation(dp(6));
        TextView icon=txt("⌕",22,GOLD_D); icon.setGravity(Gravity.CENTER); row.addView(icon,new LinearLayout.LayoutParams(dp(42),dp(46)));
        EditText q=input(t("Course, topic ya Day search karo…", "Search course, topic or Day…")); q.setText(searchQuery); q.setBackground(round(Color.TRANSPARENT,14));
        row.addView(q,new LinearLayout.LayoutParams(0,dp(46),1));
        Button go=primaryBtn(t("Khojo", "Search")); row.addView(go,new LinearLayout.LayoutParams(dp(86),dp(46)));
        go.setOnClickListener(v->{ searchQuery=q.getText().toString().trim(); showTab("Courses"); });
        return row;
    }
    private View categoryChips() {
        String[] cats={"Sab","Free","Basics","Chart","Risk","Notes","Mentorship"};
        HorizontalScrollView hs=new HorizontalScrollView(this); hs.setHorizontalScrollBarEnabled(false); hs.setClipToPadding(false);
        LinearLayout row=new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL); row.setPadding(0,dp(2),dp(16),dp(6));
        for(String cat:cats){
            boolean sel=cat.equals(selectedCategory);
            TextView c=bold(cat,13,sel?Color.WHITE:TEXT); c.setGravity(Gravity.CENTER);
            c.setPadding(dp(16),dp(10),dp(16),dp(10)); c.setBackground(sel?round(NAVY,22):roundStroke(CARD,22,STROKE));
            c.setOnClickListener(v->{ selectedCategory=cat; if("Free".equals(cat)) showTab("Free"); else showTab("Courses"); });
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-2,-2); lp.setMargins(0,0,dp(8),0); row.addView(c,lp);
        }
        hs.addView(row); return hs;
    }
    private SharedPreferences prefs(){ return getSharedPreferences("learning", MODE_PRIVATE); }
    private int updateStreak(){
        long today=System.currentTimeMillis()/86400000L; SharedPreferences sp=prefs();
        long last=sp.getLong("last_day",0); int streak=sp.getInt("streak",0);
        if(last!=today){ streak=(last==today-1)?streak+1:1; sp.edit().putLong("last_day",today).putInt("streak",streak).apply(); }
        return Math.max(1,streak);
    }
    private View streakChip(){
        LinearLayout c=new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL); c.setGravity(Gravity.CENTER);
        c.setPadding(dp(14),dp(8),dp(14),dp(8)); c.setBackground(glassBg(18, darkMode?Color.rgb(42,32,8):Color.rgb(255,247,224), GOLD));
        TextView v=bold("🔥 "+updateStreak()+" din",15,GOLD); v.setGravity(Gravity.CENTER);
        TextView l=txt("learning streak",10,MUTED); l.setGravity(Gravity.CENTER); c.addView(v); c.addView(l); return c;
    }
    private java.util.Set<String> completedDays(){ return new java.util.HashSet<>(prefs().getStringSet("completed_days",new java.util.HashSet<>())); }
    private int nextDay(){ java.util.Set<String> done=completedDays(); for(int i=1;i<=21;i++) if(!done.contains(String.valueOf(i))) return i; return 21; }
    private View progressBar(int percent){
        FrameLayout track=new FrameLayout(this); track.setBackground(round(darkMode?CARD_2:Color.rgb(226,232,240),10));
        View fill=new View(this); fill.setBackground(goldGradient(10));
        track.post(()->{ int w=(int)(track.getWidth()*Math.max(0,Math.min(100,percent))/100f); fill.setLayoutParams(new FrameLayout.LayoutParams(Math.max(dp(10),w),dp(10))); });
        track.addView(fill,new FrameLayout.LayoutParams(dp(10),dp(10))); track.setLayoutParams(new LinearLayout.LayoutParams(-1,dp(10))); return track;
    }
    private static final String[][] LESSONS={
        {"Stock Market Basics","Market, share aur Demat ki neev"},{"Investment aur Stock Market","Dono ka farak samjho"},{"Reality of Stock Market","Risk aur beginners ki galtiyan"},
        {"Demat aur Trading Account","Account kaise kaam karta hai"},{"Order Types","Market, limit aur stop order"},{"Candlestick Basics","Candle padhna seekho"},
        {"Support aur Resistance","Chart ke important level"},{"Trend aur Chart Patterns","Direction pehchano"},{"Fundamental with AI","Company samajhne ki shuruaat"},
        {"Technical Analysis","Indicator ka sahi istemal"},{"Price Action","Bina bheed ke chart padho"},{"Risk Management Stop Loss","Nuksaan control karo"},
        {"Position Sizing","Kitna risk lena hai"},{"Trading Psychology","Emotion control karo"},{"Paper Trading Practice","Bina paisa practice"},
        {"Broker Terminal","Terminal chalana seekho"},{"Watchlist aur Journal","Apni learning track karo"},{"Swing Trading Basics","Plan ke saath seekho"},
        {"Intraday ki Samajh","Tezi aur risk dono samjho"},{"Review aur Galtiyan","Apni performance sudharo"},{"Final Revision","21 din ka poora recap"}};
    private View continueLearningCard(){
        int done=completedDays().size(); int pct=done*100/21; int nd=nextDay();
        LinearLayout c=gradientCard();
        LinearLayout top=hRow(); top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(chip("▶ CONTINUE LEARNING",Color.BLACK,GOLD));
        TextView streak=txt("🔥 "+updateStreak()+" din streak",12,Color.rgb(253,224,71)); streak.setGravity(Gravity.END);
        top.addView(streak,new LinearLayout.LayoutParams(0,-2,1)); c.addView(top); c.addView(space(12));
        c.addView(bold("Day "+nd+" — "+LESSONS[nd-1][0],20,Color.WHITE)); c.addView(space(4));
        c.addView(txt(LESSONS[nd-1][1]+"  •  Stock Scorcher Masterclass",13,Color.rgb(203,213,235))); c.addView(space(14));
        c.addView(progressBar(pct)); c.addView(space(8));
        LinearLayout meta=hRow(); meta.addView(txt(done+" / 21 lessons complete",12,Color.rgb(203,213,235)),new LinearLayout.LayoutParams(0,-2,1));
        TextView pc=bold(pct+"%",13,Color.rgb(253,224,71)); pc.setGravity(Gravity.END); meta.addView(pc); c.addView(meta); c.addView(space(14));
        Button b=primaryBtn(done==0?"Seekhna Shuru Karo  →":"Wahi se Continue Karo  →");
        b.setOnClickListener(v->showMyLearning()); c.addView(b,new LinearLayout.LayoutParams(-1,dp(52))); return c;
    }
    private View freeCourseCard(){
        LinearLayout c=card(); c.setPadding(dp(12),dp(12),dp(12),dp(16));
        FrameLayout wrap=new FrameLayout(this);
        wrap.addView(roundedImage(R.drawable.thumb_masterclass,150),new FrameLayout.LayoutParams(-1,dp(150)));
        View ftint=new View(this); ftint.setBackground(thumbGradient("free")); ftint.setAlpha(0.5f);
        wrap.addView(ftint,new FrameLayout.LayoutParams(-1,dp(150)));
        TextView ftitle=bold("Day 1-3 Free Classes",18,Color.WHITE); ftitle.setPadding(dp(16),0,dp(64),dp(12));
        ftitle.setShadowLayer(dp(4),0,dp(2),Color.argb(160,0,0,0));
        wrap.addView(ftitle,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));
        TextView chip=chip("FREE COURSE",Color.BLACK,GREEN); FrameLayout.LayoutParams cl=new FrameLayout.LayoutParams(-2,-2,Gravity.TOP|Gravity.START); cl.setMargins(dp(12),dp(12),0,0); wrap.addView(chip,cl);
        TextView play=bold("▶",24,Color.BLACK); play.setGravity(Gravity.CENTER); play.setBackground(ringOval());
        FrameLayout.LayoutParams pl=new FrameLayout.LayoutParams(dp(56),dp(56),Gravity.CENTER); wrap.addView(play,pl);
        c.addView(wrap,new LinearLayout.LayoutParams(-1,dp(150))); c.addView(space(12));
        c.addView(bold("Free Day 1-3 Classes",18,TEXT)); c.addView(space(4));
        c.addView(txt("Aman Lohar  •  Beginner  •  3 lessons",12,MUTED)); c.addView(space(6));
        c.addView(txt("☆ New course • Abhi reviews nahi",12,GOLD)); c.addView(space(10));
        c.addView(progressBar(Math.min(100,completedDays().size()*100/3))); c.addView(space(12));
        Button b=primaryBtn("Free Seekho"); b.setOnClickListener(v->showTab("Free")); c.addView(b,new LinearLayout.LayoutParams(-1,dp(48))); return c;
    }
    private View instructorCard(){
        LinearLayout c=card(); c.addView(eyebrow("TUMHARA INSTRUCTOR"));
        LinearLayout row=hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
        ImageView logo=new ImageView(this); logo.setImageResource(R.drawable.stock_scorcher_logo); logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        row.addView(logo,new LinearLayout.LayoutParams(dp(72),dp(72)));
        LinearLayout t=new LinearLayout(this); t.setOrientation(LinearLayout.VERTICAL); t.setPadding(dp(16),0,0,0);
        t.addView(bold("Aman Lohar",20,TEXT)); t.addView(txt("Founder, Stock Scorcher",13,GOLD)); t.addView(space(4));
        t.addView(txt("Stock market education asaan Hindi me — basics, chart, risk aur discipline. No tips, no return promises.",13,MUTED));
        row.addView(t,new LinearLayout.LayoutParams(0,-2,1)); c.addView(row); c.addView(space(14));
        LinearLayout stats=hRow();
        String[][] ss={{"21","Modules"},{"Day 1-3","Free Classes"},{"Hindi","Bhasha"}};
        for(int i=0;i<ss.length;i++){ LinearLayout box=new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setGravity(Gravity.CENTER);
            box.setPadding(dp(4),dp(10),dp(4),dp(10)); box.setBackground(round(CARD_2,14));
            TextView v=bold(ss[i][0],15,GOLD); v.setGravity(Gravity.CENTER); TextView l=txt(ss[i][1],10,MUTED); l.setGravity(Gravity.CENTER);
            box.addView(v); box.addView(l); LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1); if(i>0)lp.setMargins(dp(8),0,0,0); stats.addView(box,lp); }
        c.addView(stats); return c;
    }
    private void showMyLearning(){ navigate("My Learning", true); }
    private void showMyLearningScreen(){
        shell("Courses"); tab="My Learning"; LinearLayout p=page();
        p.addView(eyebrow("MY LEARNING")); p.addView(bold("Meri Seekh",28,TEXT));
        p.addView(txt("Day 1 se Day 21 tak — ek ek lesson complete karo, progress yahi dikhega.",14,MUTED)); p.addView(space(14));
        p.addView(continueLearningCard()); p.addView(space(18));
        if (completedDays().size() >= 21) {
            LinearLayout cert = gradientCard();
            cert.addView(chip("🏆 COURSE COMPLETE", Color.BLACK, GOLD)); cert.addView(space(10));
            cert.addView(bold("Badhaai ho! 21 lessons complete", 20, Color.WHITE)); cert.addView(space(4));
            cert.addView(txt("Tumhara certificate taiyaar hai — dekho aur doston ke saath share karo.", 13, Color.rgb(203,213,235)));
            cert.addView(space(14));
            Button cb = primaryBtn("🏆 Certificate Dekho  →");
            cb.setOnClickListener(v -> navigate("Certificate", true));
            cert.addView(cb, new LinearLayout.LayoutParams(-1, dp(52)));
            p.addView(cert); p.addView(space(18));
        }
        p.addView(sectionHead("21-Day Curriculum",null,null)); p.addView(space(10));
        java.util.Set<String> done=completedDays();
        for(int i=1;i<=21;i++){
            final int day=i; boolean isDone=done.contains(String.valueOf(i)); boolean isNext=i==nextDay();
            LinearLayout c=card(); c.setPadding(dp(16),dp(14),dp(16),dp(14));
            if(isNext) c.setBackground(glassBg(24, darkMode?Color.rgb(42,32,8):Color.rgb(255,247,224), GOLD));
            LinearLayout row=hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
            TextView num=bold(isDone?"✓":String.valueOf(i),16,isDone?Color.BLACK:GOLD); num.setGravity(Gravity.CENTER);
            num.setBackground(isDone?ringOval():roundStroke(CARD_2,24,STROKE)); row.addView(num,new LinearLayout.LayoutParams(dp(46),dp(46)));
            LinearLayout t=new LinearLayout(this); t.setOrientation(LinearLayout.VERTICAL); t.setPadding(dp(14),0,0,0);
            t.addView(eyebrow("DAY "+i+(i<=3?"  •  FREE":isNext?"  •  NEXT LESSON":"")));
            t.addView(bold(LESSONS[i-1][0],16,TEXT)); t.addView(txt(LESSONS[i-1][1],12.5f,MUTED));
            row.addView(t,new LinearLayout.LayoutParams(0,-2,1));
            TextView play=txt("▶",16,GOLD); play.setGravity(Gravity.CENTER); row.addView(play,new LinearLayout.LayoutParams(dp(36),dp(46)));
            c.addView(row); c.addView(space(10));
            Button toggle=secondaryBtn(isDone?"✓ Complete hai — undo karo":"Lesson Complete Mark Karo"); toggle.setGravity(Gravity.CENTER);
            toggle.setOnClickListener(v->{ java.util.Set<String> d=completedDays(); boolean adding=!d.contains(String.valueOf(day));
                if(adding)d.add(String.valueOf(day)); else d.remove(String.valueOf(day));
                SharedPreferences.Editor ed=prefs().edit().putStringSet("completed_days",d);
                if(adding && d.size()>=21 && prefs().getLong("cert_date",0)==0) ed.putLong("cert_date",System.currentTimeMillis());
                ed.apply();
                if(adding && d.size()>=21){ toast("🏆 21 lessons complete! Certificate mil gaya"); navigate("Certificate",true); }
                else showMyLearningScreen(); });
            c.addView(toggle,new LinearLayout.LayoutParams(-1,dp(44)));
            c.setOnClickListener(v->openLesson(day));
            p.addView(c); p.addView(space(10));
        }
        Button open=primaryBtn("Revision Quiz Khelo  →"); open.setOnClickListener(v->navigate("Quiz",true));
        p.addView(open,new LinearLayout.LayoutParams(-1,dp(52)));
        content.addView(scroll(p)); animatePage(p);
    }

    
        private View quickCard(String icon, String title, String sub, Runnable click) {
        LinearLayout c = card();
        TextView ic = txt(icon, 18, GOLD);
        ic.setGravity(Gravity.CENTER);
        ic.setBackground(round(CARD_2, 14));
        c.addView(ic, new LinearLayout.LayoutParams(dp(44), dp(44)));
        c.addView(space(10));
        c.addView(bold(title, 15, TEXT));
        c.addView(txt(sub, 12, MUTED));
        c.setOnClickListener(v -> click.run());
        return c;
    }

    private TextView statusLine(String label, String value) {
        TextView t = txt(label + "\n" + value, 13, MUTED);
        t.setLineSpacing(dp(3), 1f);
        t.setPadding(0, dp(4), 0, dp(4));
        return t;
    }

    private void loadAccess(TextView courseLine, TextView memberLine) {
        run(() -> {
            String courseTxt, memberTxt;
            try {
                JSONObject purchase = api.readPurchase();
                courseTxt = ApiClient.hasCoursePurchase(purchase)
                        ? "Course\n✓ " + safe(ApiClient.purchaseName(purchase), "Course Access")
                        : "Course\nAbhi koi course nahi — Free Classes se shuru karo";
            } catch (Exception e) { courseTxt = "Course\nStatus load nahi hua, net check karo"; }
            try {
                JSONObject m = api.readMembership();
                memberTxt = ApiClient.hasActiveMembership(m)
                        ? "Membership\n✓ Active — " + safe(ApiClient.fieldString(m, "plan"), "Membership")
                        : "Membership\nActive nahi hai";
            } catch (Exception e) { memberTxt = "Membership\nStatus load nahi hua"; }
            final String ct = courseTxt, mt = memberTxt;
            runUi(() -> { courseLine.setText(ct); memberLine.setText(mt); });
        });
    }

    // ---------- COURSES ----------
private void showCourses() {
        shell("Courses"); LinearLayout p=page();
        p.addView(eyebrow("LEARNING PLATFORM")); p.addView(bold("Courses",28,TEXT));
        p.addView(txt("Apna course chuno — bade thumbnail, saaf details, Hindi me seekho.",14,MUTED)); p.addView(space(14));
        p.addView(searchBar()); p.addView(space(12)); p.addView(categoryChips()); p.addView(space(16));
        p.addView(continueLearningCard()); p.addView(space(20));
        String q=searchQuery.toLowerCase();
        boolean any=false;
        if(("Sab".equals(selectedCategory)||"Free".equals(selectedCategory)||"Basics".equals(selectedCategory)) && (q.isEmpty()||"free basics day".contains(q))){
            p.addView(sectionHead("Free se Shuru Karo",null,null)); p.addView(space(10)); p.addView(freeCourseCard()); p.addView(space(18)); any=true;
        }
        p.addView(sectionHead(searchQuery.isEmpty()?"Sab Courses":"Search: "+searchQuery,null,null)); p.addView(space(10));
        for(Course c:courses){
            boolean catOk="Sab".equals(selectedCategory)||c.category.equals(selectedCategory)||("Basics".equals(selectedCategory)&&"premium".equals(c.id))||("Mentorship".equals(selectedCategory)&&"pro-mentorship".equals(c.id));
            boolean qOk=q.isEmpty()||(c.name+" "+c.desc+" "+c.category+" "+c.level).toLowerCase().contains(q);
            if(catOk&&qOk){ p.addView(courseCard(c,false)); p.addView(space(14)); any=true; }
        }
        if(!any){ p.addView(txt("Is search me course nahi mila. Category badal kar dekho.",14,MUTED)); p.addView(space(14)); }
        if(!searchQuery.isEmpty()){ Button clear=secondaryBtn("Search Clear Karo"); clear.setGravity(Gravity.CENTER);
            clear.setOnClickListener(v->{searchQuery="";selectedCategory="Sab";showCourses();}); p.addView(clear,new LinearLayout.LayoutParams(-1,dp(48))); p.addView(space(16)); }
        p.addView(instructorCard()); p.addView(space(22));
        p.addView(sectionHead("Membership Plans",null,null)); p.addView(space(6));
        p.addView(txt("Tools, calculators, practice aur live doubt sessions ke liye.",13,MUTED)); p.addView(space(10));
        for(Plan plan:plans){ p.addView(planCard(plan)); p.addView(space(14)); }
        TextView note=txt("Payment Razorpay se secure hota hai. Ye education hai — koi buy/sell tip ya return ki guarantee nahi.",11.5f,MUTED);
        note.setGravity(Gravity.CENTER); p.addView(note);
        content.addView(scroll(p)); animatePage(p);
    }

    
        private View courseCard(Course c, boolean compact) {
        LinearLayout card = card();
        boolean heroCourse = "premium".equals(c.id);
        if (heroCourse) card.setBackground(glassBg(24, darkMode?Color.rgb(24,30,52):Color.WHITE, GOLD));
        card.setElevation(dp(heroCourse ? 14 : 8));
        card.setPadding(dp(12), dp(12), dp(12), dp(16));
        FrameLayout imgWrap = new FrameLayout(this);
        ImageView img = roundedImage(c.image, compact ? 150 : 205);
        imgWrap.addView(img, new FrameLayout.LayoutParams(-1, dp(compact ? 150 : 205)));
        TextView overlayChip = chip(heroCourse ? "★ " + c.badge : c.badge, Color.BLACK, GOLD);
        FrameLayout.LayoutParams ocLp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        ocLp.setMargins(dp(12), dp(12), 0, 0);
        imgWrap.addView(overlayChip, ocLp);
        View tint = new View(this); tint.setBackground(thumbGradient(c.id)); tint.setAlpha(0.55f);
        imgWrap.addView(tint, new FrameLayout.LayoutParams(-1, dp(compact ? 150 : 205)));
        TextView thumbTitle = bold(c.name, compact ? 17 : 21, Color.WHITE);
        thumbTitle.setPadding(dp(16), 0, dp(64), dp(14)); thumbTitle.setShadowLayer(dp(4), 0, dp(2), Color.argb(160,0,0,0));
        imgWrap.addView(thumbTitle, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        ChartView mini = new ChartView(this);
        mini.setAlpha(0.35f);
        FrameLayout.LayoutParams miniLp = new FrameLayout.LayoutParams(-1, dp(64), Gravity.BOTTOM);
        imgWrap.addView(mini, miniLp);
        TextView playBtn = bold("▶", 20, Color.BLACK); playBtn.setGravity(Gravity.CENTER); playBtn.setBackground(ringOval()); playBtn.setElevation(dp(10));
        FrameLayout.LayoutParams playLp = new FrameLayout.LayoutParams(dp(52), dp(52), Gravity.CENTER); imgWrap.addView(playBtn, playLp);
        card.addView(imgWrap, new LinearLayout.LayoutParams(-1, dp(compact ? 150 : 205)));
        card.addView(space(12));
        LinearLayout badgeRow = hRow();
        badgeRow.addView(chip(c.badge, Color.BLACK, GOLD));
        TextView meta = txt(c.meta, 11, MUTED);
        meta.setGravity(Gravity.END);
        badgeRow.addView(meta, new LinearLayout.LayoutParams(0, -2, 1));
        card.addView(badgeRow);
        card.addView(space(8));
        card.addView(bold(c.name, compact ? 17 : 20, TEXT));
        card.addView(space(4));
        TextView desc = txt(c.desc, 13, MUTED);
        desc.setLineSpacing(dp(3), 1f);
        card.addView(desc);
        card.addView(space(6));
        card.addView(txt("Aman Lohar  •  " + c.level + "  •  " + c.lessons + " lessons", 12, MUTED));
        card.addView(space(4));
        card.addView(txt("☆ New course • Abhi reviews nahi  •  " + c.category, 12, GOLD));
        card.addView(space(10));
        TextView perks = txt("✦ Hindi me samjhaya   ✦ Step-by-step   ✦ Education only", 11, GOLD);
        card.addView(perks);
        card.addView(space(12));
        LinearLayout priceRow = hRow();
        priceRow.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout priceCol = new LinearLayout(this);
        priceCol.setOrientation(LinearLayout.VERTICAL);
        priceCol.addView(bold("₹" + inr(c.price), 24, TEXT));
        priceCol.addView(txt("one-time • app + website access", 10.5f, MUTED));
        priceRow.addView(priceCol, new LinearLayout.LayoutParams(0, -2, 1));
        Button buy = primaryBtn("Details Dekho");
        buy.setOnClickListener(v -> courseDialog(c));
        priceRow.addView(buy, new LinearLayout.LayoutParams(dp(138), dp(48)));
        card.addView(priceRow);
        return card;
    }

    private View planCard(Plan plan) {
        LinearLayout card = card();
        card.setPadding(dp(12), dp(12), dp(12), dp(16));
        FrameLayout planWrap = new FrameLayout(this);
        planWrap.addView(roundedImage(plan.image, 130), new FrameLayout.LayoutParams(-1, dp(130)));
        View ptint = new View(this); ptint.setBackground(thumbGradient(plan.name)); ptint.setAlpha(0.5f);
        planWrap.addView(ptint, new FrameLayout.LayoutParams(-1, dp(130)));
        TextView ptitle = bold(plan.name + " Membership", 20, Color.WHITE);
        ptitle.setPadding(dp(16), 0, dp(16), dp(12)); ptitle.setShadowLayer(dp(4), 0, dp(2), Color.argb(160,0,0,0));
        planWrap.addView(ptitle, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        card.addView(planWrap, new LinearLayout.LayoutParams(-1, dp(130)));
        card.addView(space(12));
        card.addView(chip(plan.badge, Color.BLACK, GREEN));
        card.addView(space(8));
        card.addView(bold(plan.name + " Membership", 20, TEXT));
        card.addView(space(4));
        card.addView(txt(plan.desc, 13, MUTED));
        card.addView(space(10));
        String[] feats = {"Structured learning modules", "Paper-trading practice",
                "Risk calculators", "Live doubt sessions", "Educational updates"};
        for (String f : feats) {
            TextView line = txt("✓   " + f, 13.5f, TEXT);
            line.setPadding(0, dp(3), 0, dp(3));
            card.addView(line);
        }
        card.addView(space(12));
        LinearLayout priceRow = hRow();
        priceRow.setGravity(Gravity.CENTER_VERTICAL);
        priceRow.addView(bold("₹" + inr(plan.price) + " " + plan.per, 21, TEXT),
                new LinearLayout.LayoutParams(0, -2, 1));
        Button buy = primaryBtn("Plan Dekho");
        buy.setOnClickListener(v -> planDialog(plan));
        priceRow.addView(buy, new LinearLayout.LayoutParams(dp(124), dp(48)));
        card.addView(priceRow);
        return card;
    }

    // ---------- FREE CLASSES ----------
    private void showFree() {
        shell("Free");
        LinearLayout p = page();
        FrameLayout heroWrap = new FrameLayout(this);
        LinearLayout hero = gradientCard();
        hero.addView(chip("✦ 100% FREE • DAY 1-3", Color.BLACK, GOLD));
        hero.addView(space(10));
        hero.addView(bold("Pehle seekho,\nphir faisla karo", 29, Color.WHITE));
        hero.addView(space(6));
        hero.addView(txt("3 din ki free classes me stock market ki neev samjho — bina paisa lagaye, asaan Hindi me.", 13.5f, Color.rgb(215, 219, 232)));
        hero.addView(space(14));
        hero.addView(statsRow());
        heroWrap.addView(hero, new FrameLayout.LayoutParams(-1, -2));
        ChartView freeChart = new ChartView(this);
        freeChart.setAlpha(0.30f);
        FrameLayout.LayoutParams fcLp = new FrameLayout.LayoutParams(-1, dp(120), Gravity.BOTTOM);
        fcLp.setMargins(dp(6), 0, dp(6), dp(72));
        heroWrap.addView(freeChart, fcLp);
        p.addView(heroWrap);
        p.addView(space(20));
        p.addView(sectionHead("Sab Free Resources — App Me Hi", null, null)); p.addView(space(10));
        String[][] hub = {
            {"▶", "Day 1-3 Free Classes", "Neeche request/approval ke baad video app me"},
            {"▤", "Beginner Notes (7 Din)", "Roz ke notes, bina download"},
            {"✎", "Revision Quiz", "10 sawal, turant score"},
            {"∑", "Calculators & Tools", "SIP, brokerage, CAGR, risk-reward, average"},
            {"☰", "Blog Articles", "Seekhne wale articles app me"},
            {"✉", "Stock Scorcher Family Form", "Form app ke andar hi bharo"},
            {"🔴", "Live Class", "Agli live class ka time yahi"},
            {"☀", "Aaj ka Sawal", "Roz ek sawal, streak banao"},
            {"📈", "Paper Trading", "Bina asli paisa practice"},
            {"★", "Watchlist", "Seekhne ke liye shares track karo"},
            {"📖", "Glossary", "Market shabdon ke asaan matlab"},
            {"📓", "Trading Journal", "Trade ki wajah, seekh aur report"},
            {"🗓", "Market Holidays 2027", "Kab market band rahega"},
            {"🏢", "IPO Seekho", "IPO kya hai, apply kaise hota hai"},
            {"🧺", "Mutual Fund / ETF Seekho", "SIP, NAV, ETF ka farak"},
            {"⚠", "Options Seekho", "Call-Put basics, risk ke saath"},
            {"📊", "Indicators Seekho", "RSI, MACD, VWAP asaan bhasha me"},
            {"🏭", "Fundamentals Seekho", "Company ki kamai-karz padhna"},
            {"🤝", "Community", "Instagram, YouTube, Telegram, WhatsApp"},
            {"?", "Doubt Poochho", "Apna sawal bhejo"}};
        Runnable[] hubClicks = {
            () -> toast("Neeche Day 1-3 section me request bhejo"),
            () -> navigate("Notes", true), () -> navigate("Quiz", true),
            () -> navigate("Calculators", true), this::showBlog, () -> navigate("Form", true),
            () -> navigate("Live", true), () -> navigate("DailyQuestion", true),
            () -> navigate("PaperTrading", true), () -> navigate("Watchlist", true),
            () -> navigate("Glossary", true),
            () -> navigate("Journal", true), () -> navigate("Holidays", true),
            () -> navigate("IpoLearn", true), () -> navigate("MfLearn", true),
            () -> navigate("OptionsLearn", true), () -> navigate("IndicatorsLearn", true),
            () -> navigate("FundamentalsLearn", true), () -> navigate("Community", true),
            () -> navigate("Doubt", true)};
        for (int i = 0; i < hub.length; i++) p.addView(menuRow(hub[i][0], hub[i][1], hub[i][2], hubClicks[i]));
        p.addView(space(10));

        String[][] days = {
                {"DAY 1", "Stock Market Basics", "Market kya hai, share kya hota hai, Demat account kyun chahiye."},
                {"DAY 2", "Investment aur Trading", "Dono me farak, chart ki pehchan aur sahi soch."},
                {"DAY 3", "Market ki Reality", "Risk, galtiyan aur beginners ko kya nahi karna chahiye."}
        };
        for (String[] d : days) {
            LinearLayout c = card();
            LinearLayout row = hRow();
            TextView num = bold(d[0].replace("DAY ", ""), 20, Color.BLACK);
            num.setGravity(Gravity.CENTER);
            num.setBackground(ringOval());
            num.setElevation(dp(8));
            row.addView(num, new LinearLayout.LayoutParams(dp(48), dp(48)));
            LinearLayout texts = new LinearLayout(this);
            texts.setOrientation(LinearLayout.VERTICAL);
            texts.setPadding(dp(14), 0, 0, 0);
            texts.addView(eyebrow(d[0] + " • FREE"));
            texts.addView(bold(d[1], 17, TEXT));
            texts.addView(txt(d[2], 13, MUTED));
            row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
            c.addView(row);
            p.addView(c);
            p.addView(space(12));
        }
        p.addView(space(6));
        p.addView(sectionHead("Access kaise milega?", null, null));
        p.addView(space(10));
        String[] steps = {
                "1  •  Neeche button se app me hi request bhejo",
                "2  •  Approval ka wait karo (status yahi dikhega)",
                "3  •  Approval ke baad Day 1-3 videos app me hi chalengi"
        };
        LinearLayout stepCard = card();
        for (int i = 0; i < steps.length; i++) {
            TextView s = txt(steps[i], 14, TEXT);
            s.setPadding(0, dp(6), 0, dp(6));
            stepCard.addView(s);
            if (i < steps.length - 1) stepCard.addView(divider());
        }
        p.addView(stepCard);
        p.addView(space(16));
        LinearLayout freeBox = new LinearLayout(this);
        freeBox.setOrientation(LinearLayout.VERTICAL);
        p.addView(freeBox);
        loadFreeState(freeBox);
        p.addView(space(20));

        LinearLayout row = hRow();
        row.addView(quickCard("✎", "Revision Quiz", "Seekha hua test karo", () -> navigate("Quiz", true)), halfLp(false));
        row.addView(quickCard("▤", "Beginner Notes", "7 din ke notes", () -> navigate("Notes", true)), halfLp(true));
        p.addView(row);
        p.addView(space(16));
        TextView note = txt("Free classes ke baad hi course ka faisla lo. Koi jaldi nahi, koi pressure nahi.", 12, MUTED);
        note.setGravity(Gravity.CENTER);
        p.addView(note);
        content.addView(scroll(p));
        animatePage(p);
    }

    // ---------- PROFILE ----------
    private void showProfile() {
        shell("Profile");
        LinearLayout p = page();
        p.addView(eyebrow("TUMHARA ACCOUNT"));
        p.addView(bold("Profile", 28, TEXT));
        p.addView(space(16));

        FrameLayout headWrap = new FrameLayout(this);
        LinearLayout head = gradientCard();
        LinearLayout row = hRow();
        row.setGravity(Gravity.CENTER_VERTICAL);
        View avatar = avatarView(70, 24);
        avatar.setOnClickListener(v -> editProfile());
        row.addView(avatar, new LinearLayout.LayoutParams(dp(70), dp(70)));
        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding(dp(16), 0, 0, 0);
        texts.addView(bold(displayName(), 21, Color.WHITE));
        texts.addView(txt(api.getEmail(), 13, Color.rgb(203,213,235)));
        texts.addView(space(6));
        texts.addView(chip("STOCK SCORCHER STUDENT", Color.BLACK, GOLD));
        row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
        head.addView(row);
        head.addView(space(16));
        head.addView(statsRow());
        headWrap.addView(head, new FrameLayout.LayoutParams(-1, -2));
        ChartView profileChart = new ChartView(this);
        profileChart.setAlpha(0.25f);
        FrameLayout.LayoutParams pcLp = new FrameLayout.LayoutParams(-1, dp(96), Gravity.BOTTOM);
        pcLp.setMargins(dp(6), 0, dp(6), dp(64));
        headWrap.addView(profileChart, pcLp);
        p.addView(headWrap);
        p.addView(space(14));

        LinearLayout access = card();
        TextView courseLine = statusLine("Course", "Check ho raha hai…");
        TextView memberLine = statusLine("Membership", "Check ho raha hai…");
        access.addView(courseLine);
        access.addView(divider());
        access.addView(memberLine);
        p.addView(access);
        p.addView(space(20));

        p.addView(menuRow("✎", "Edit Profile & Settings", "Naam, photo, password, theme", this::editProfile));
        p.addView(menuRow("▦", "My Learning", "Day 1-21 progress dekho", this::showMyLearning));
        p.addView(menuRow("▶", "Free Classes", "Day 1-3 free", () -> showTab("Free")));
        p.addView(menuRow("★", "Membership", "Plans aur access", () -> showTab("Courses")));
        p.addView(menuRow("☰", "Blog", "Articles padho", this::showBlog));
        p.addView(menuRow("✎", "Revision Quiz", "Seekha hua test karo", () -> navigate("Quiz", true)));
        p.addView(menuRow("▤", "Beginner Notes", "7 din ke notes app me", () -> navigate("Notes", true)));
        p.addView(menuRow("🔴", "Live Class", "Agli class ka time aur join link", () -> navigate("Live", true)));
        p.addView(menuRow("☀", "Aaj ka Sawal", "Roz ek sawal — streak dekho", () -> navigate("DailyQuestion", true)));
        p.addView(menuRow("📈", "Paper Trading", "Virtual paisa se practice, asli paisa nahi", () -> navigate("PaperTrading", true)));
        p.addView(menuRow("★", "Watchlist", "Apne shares seekhne ke liye track karo", () -> navigate("Watchlist", true)));
        p.addView(menuRow("📖", "Glossary", "Market shabdon ke matlab Hindi me", () -> navigate("Glossary", true)));
        p.addView(menuRow("📓", "Trading Journal", "Entries, summary aur report export", () -> navigate("Journal", true)));
        p.addView(menuRow("🗓", "Market Holidays 2027", "Agli chhutti kab hai", () -> navigate("Holidays", true)));
        p.addView(menuRow("🎓", "Seekho: IPO • MF • Options", "Indicators aur fundamentals bhi", () -> navigate("IpoLearn", true)));
        p.addView(menuRow("🤝", "Community", "Stock Scorcher Family se judo", () -> navigate("Community", true)));
        p.addView(menuRow("👋", "Welcome Guide", "Naye user ke 4 kadam phir dekho", () -> navigate("Welcome", true)));
        p.addView(menuRow("?", "Doubt Poochho", "Sawal likho, WhatsApp par bhejo", () -> navigate("Doubt", true)));
        p.addView(menuRow("↗", "Refer & Earn", "Partner status, commission, withdraw", this::showRefer));
        p.addView(menuRow("🏆", "Mera Certificate", completedDays().size() >= 21
                ? "21 lessons complete — certificate dekho aur share karo"
                : completedDays().size() + " / 21 lessons complete — pura karo, certificate pao",
                () -> navigate("Certificate", true)));
        p.addView(menuRow("🔔", "Roz Learning Reminder", reminderStatusText(), this::toggleReminder));
        p.addView(menuRow("✆", "WhatsApp Support", "Madad ke liye message karo", () -> openUrl(WHATSAPP_URL)));
        p.addView(menuRow("⤴", t("App Share Karo", "Share the App"),
                t("Doston ko bhejo — free classes ke saath", "Send to friends — with free classes"), this::shareApp));
        p.addView(menuRow("🌐", t("Bhasha: Hindi", "Language: English"),
                t("English me badalne ke liye dabao", "Tap to switch to Hindi"), this::toggleLanguage));
        p.addView(menuRow("⬆", t("App Update Check Karo", "Check for App Update"),
                updateAvailable ? t("Naya version v" + updateVersion + " available hai", "New version v" + updateVersion + " available")
                        : t("Abhi version " + APP_VERSION_NAME + " hai", "Current version " + APP_VERSION_NAME),
                () -> { if (updateAvailable) showUpdateDialog(); else checkForUpdate(true); }));
        p.addView(menuRow("Aa", "Font Size: " + fontSizeText(), "Chhota / Normal / Bada — dabakar badlo", this::cycleFontSize));
        p.addView(menuRow("🔒", "Fingerprint Lock: " + (biometricEnabled() ? "On" : "Off"),
                "App khulte hi fingerprint/face/PIN maangega", this::toggleBiometric));
        p.addView(menuRow(darkMode ? "☀" : "🌙", darkMode ? "Light Mode Karo" : "Dark Mode Karo",
                darkMode ? "Safed professional theme" : "Kaali premium theme", this::toggleTheme));
        p.addView(space(8));
        Button logout = dangerBtn("Logout");
        logout.setOnClickListener(v -> confirmLogout());
        p.addView(logout, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(space(16));
        TextView ver = txt("Stock Scorcher v" + APP_VERSION_NAME + " • Learn | Analyze | Grow\nEducational content only, not financial advice.", 11, MUTED);
        ver.setGravity(Gravity.CENTER);
        ver.setLineSpacing(dp(3), 1f);
        p.addView(ver);

        content.addView(scroll(p));
        animatePage(p);
        loadAccess(courseLine, memberLine);
        if (api.getPhotoUrl().isEmpty()) run(() -> {
            try { String ph = api.refreshPhotoUrl();
                if (!ph.isEmpty()) runUi(() -> { if ("Profile".equals(currentScreen)) showProfile(); });
            } catch (Exception ignored) { }
        });
    }

    private View menuRow(String icon, String title, String sub, Runnable click) {
        LinearLayout c = card();
        c.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout row = hRow();
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView ic = txt(icon, 17, GOLD);
        ic.setGravity(Gravity.CENTER);
        ic.setBackground(round(CARD_2, 14));
        row.addView(ic, new LinearLayout.LayoutParams(dp(44), dp(44)));
        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding(dp(14), 0, 0, 0);
        texts.addView(bold(title, 15.5f, TEXT));
        texts.addView(txt(sub, 12, MUTED));
        row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
        row.addView(txt("›", 22, MUTED));
        c.addView(row);
        c.setOnClickListener(v -> click.run());
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.addView(c);
        wrap.addView(space(10));
        return wrap;
    }

    private void confirmLogout() {
        new AlertDialog.Builder(this)
                .setTitle("Logout karein?")
                .setMessage("Tumhara account aur access safe rahega. Wapas login karke sab mil jayega.")
                .setPositiveButton("Logout", (d, w) -> { api.logout(); authSignup = false; backStack.clear(); currentScreen = ""; showAuth(); })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void editProfile() { navigate("Settings", true); }
    private void showRefer() { navigate("Refer", true); }

    // Avatar: saved photo (data URL) if any, else gold initials circle.
    private View avatarView(int sizeDp, float textSize) {
        Bitmap bmp = decodePhoto(api.getPhotoUrl());
        if (bmp != null) {
            ImageView img = new ImageView(this);
            img.setImageBitmap(bmp);
            img.setScaleType(ImageView.ScaleType.CENTER_CROP);
            img.setClipToOutline(true);
            img.setOutlineProvider(new ViewOutlineProvider() {
                @Override public void getOutline(View view, Outline outline) {
                    outline.setOval(0, 0, view.getWidth(), view.getHeight());
                }
            });
            img.setElevation(dp(8));
            return img;
        }
        TextView t = bold(initials(displayName()), textSize, Color.BLACK);
        t.setGravity(Gravity.CENTER);
        t.setBackground(ringOval());
        t.setElevation(dp(8));
        return t;
    }
    private Bitmap decodePhoto(String dataUrl) {
        try {
            if (dataUrl == null || !dataUrl.startsWith("data:image")) return null;
            String b64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Exception e) { return null; }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_PHOTO || resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        run(() -> {
            try {
                String dataUrl = compressPhoto(uri);
                Bitmap bmp = decodePhoto(dataUrl);
                runUi(() -> {
                    pendingPhoto = dataUrl;
                    if (settingsPhoto != null && bmp != null) settingsPhoto.setImageBitmap(bmp);
                    toast("Photo select ho gaya — Save dabao ✓");
                });
            } catch (Exception e) {
                runUi(() -> message("Photo nahi lagi", "Doosri photo try karo. " + e.getMessage()));
            }
        });
    }

    // Center-crop square, resize 512px, JPEG-compress until data URL < 650k
    // chars (Firestore rules cap photoURL at 900k, same as website).
    private String compressPhoto(Uri uri) throws Exception {
        Bitmap src;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            src = BitmapFactory.decodeStream(in);
        }
        if (src == null) throw new Exception("Photo padhi nahi gayi");
        int side = Math.min(src.getWidth(), src.getHeight());
        Bitmap square = Bitmap.createBitmap(src, (src.getWidth() - side) / 2, (src.getHeight() - side) / 2, side, side);
        Bitmap scaled = Bitmap.createScaledBitmap(square, 512, 512, true);
        for (int q = 82; q >= 30; q -= 13) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            scaled.compress(Bitmap.CompressFormat.JPEG, q, out);
            String url = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            if (url.length() < 650_000) return url;
        }
        Bitmap small = Bitmap.createScaledBitmap(square, 256, 256, true);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        small.compress(Bitmap.CompressFormat.JPEG, 70, out);
        return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    // ---------- EDIT PROFILE & SETTINGS (full screen, app ke andar) ----------
    private void showSettings() {
        shell("Profile");
        pendingPhoto = null;
        LinearLayout p = page();
        p.addView(eyebrow("PROFILE & SETTINGS"));
        p.addView(bold("Edit Profile", 28, TEXT));
        p.addView(space(16));

        LinearLayout photoCard = card();
        photoCard.setGravity(Gravity.CENTER_HORIZONTAL);
        settingsPhoto = new ImageView(this);
        Bitmap cur = decodePhoto(api.getPhotoUrl());
        if (cur != null) settingsPhoto.setImageBitmap(cur);
        else settingsPhoto.setImageResource(R.drawable.stock_scorcher_logo);
        settingsPhoto.setScaleType(ImageView.ScaleType.CENTER_CROP);
        settingsPhoto.setClipToOutline(true);
        settingsPhoto.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setOval(0, 0, view.getWidth(), view.getHeight());
            }
        });
        LinearLayout.LayoutParams phLp = new LinearLayout.LayoutParams(dp(110), dp(110));
        phLp.gravity = Gravity.CENTER_HORIZONTAL;
        photoCard.addView(settingsPhoto, phLp);
        photoCard.addView(space(12));
        Button pick = secondaryBtn("📷  Gallery se Photo Lagao");
        pick.setGravity(Gravity.CENTER);
        pick.setOnClickListener(v -> {
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.setType("image/*");
            i.addCategory(Intent.CATEGORY_OPENABLE);
            try { startActivityForResult(Intent.createChooser(i, "Profile photo chuno"), REQ_PHOTO); }
            catch (Exception e) { message("Gallery nahi khuli", e.getMessage()); }
        });
        photoCard.addView(pick, new LinearLayout.LayoutParams(-1, dp(50)));
        p.addView(photoCard);
        p.addView(space(14));

        LinearLayout info = card();
        info.addView(fieldLabel("Naam"));
        EditText name = input("Tumhara naam");
        name.setText(displayName());
        name.setSelection(name.length());
        info.addView(name, new LinearLayout.LayoutParams(-1, dp(54)));
        info.addView(space(14));
        info.addView(fieldLabel("Email (login ke liye)"));
        EditText email = input("Email");
        email.setText(api.getEmail());
        email.setEnabled(false);
        email.setTextColor(MUTED);
        info.addView(email, new LinearLayout.LayoutParams(-1, dp(54)));
        info.addView(space(6));
        info.addView(txt("Email badalna ho to WhatsApp support par batao.", 12, MUTED));
        info.addView(space(16));
        Button save = primaryBtn("Profile Save Karo");
        info.addView(save, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(info);
        p.addView(space(14));
        save.setOnClickListener(v -> {
            String n = name.getText().toString().trim();
            if (n.length() < 2) { toast("Naam likho"); return; }
            save.setEnabled(false); save.setText("Save ho raha hai…");
            String photo = pendingPhoto;
            run(() -> {
                try {
                    api.updateProfile(n, photo);
                    runUi(() -> { toast("Profile update ho gaya ✓"); navigate("Profile", false); });
                } catch (Exception e) {
                    runUi(() -> { save.setEnabled(true); save.setText("Profile Save Karo");
                        message("Update nahi hua", friendlyAuthError(e.getMessage())); });
                }
            });
        });

        LinearLayout passCard = card();
        passCard.addView(bold("Password Badlo", 17, TEXT));
        passCard.addView(space(12));
        passCard.addView(fieldLabel("Abhi wala password"));
        EditText curPass = input("Current password");
        curPass.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        passCard.addView(curPass, new LinearLayout.LayoutParams(-1, dp(54)));
        passCard.addView(space(12));
        passCard.addView(fieldLabel("Naya password"));
        EditText newPass = input("Naya password (kam se kam 6 akshar)");
        newPass.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        passCard.addView(newPass, new LinearLayout.LayoutParams(-1, dp(54)));
        passCard.addView(space(12));
        passCard.addView(fieldLabel("Naya password phir se"));
        EditText confirmPass = input("Confirm naya password");
        confirmPass.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        passCard.addView(confirmPass, new LinearLayout.LayoutParams(-1, dp(54)));
        passCard.addView(space(16));
        Button change = primaryBtn("Password Change Karo");
        passCard.addView(change, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(passCard);
        p.addView(space(14));
        change.setOnClickListener(v -> {
            String c = curPass.getText().toString();
            String n = newPass.getText().toString();
            String cf = confirmPass.getText().toString();
            if (c.isEmpty()) { toast("Abhi wala password likho"); return; }
            if (n.length() < 6) { toast("Naya password kam se kam 6 akshar ka rakho"); return; }
            if (!n.equals(cf)) { toast("Dono naye password ek jaise nahi hain"); return; }
            if (n.equals(c)) { toast("Naya password purane se alag rakho"); return; }
            change.setEnabled(false); change.setText("Change ho raha hai…");
            run(() -> {
                try {
                    api.changePassword(c, n);
                    runUi(() -> { change.setEnabled(true); change.setText("Password Change Karo");
                        curPass.setText(""); newPass.setText(""); confirmPass.setText("");
                        message("Ho gaya ✓", "Password badal gaya. Agli baar naye password se login karna."); });
                } catch (Exception e) {
                    runUi(() -> { change.setEnabled(true); change.setText("Password Change Karo");
                        message("Password nahi badla", friendlyAuthError(e.getMessage())); });
                }
            });
        });

        p.addView(reminderCard()); p.addView(space(10));
        p.addView(menuRow("🌐", t("Bhasha: Hindi", "Language: English"),
                t("English me badalne ke liye dabao", "Tap to switch to Hindi"), this::toggleLanguage));
        p.addView(menuRow("⤴", t("App Share Karo", "Share the App"),
                t("Doston ko bhejo — free classes ke saath", "Send to friends — with free classes"), this::shareApp));
        p.addView(menuRow("⬆", t("App Update Check Karo", "Check for App Update"),
                t("Abhi version " + APP_VERSION_NAME + " hai", "Current version " + APP_VERSION_NAME),
                () -> { if (updateAvailable) showUpdateDialog(); else checkForUpdate(true); }));
        p.addView(menuRow(darkMode ? "☀" : "🌙", darkMode ? "Light Mode Karo" : "Dark Mode Karo",
                darkMode ? "Safed professional theme" : "Kaali premium theme", this::toggleTheme));
        Button logout = dangerBtn("Logout");
        logout.setOnClickListener(v -> confirmLogout());
        p.addView(logout, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(space(16));
        content.addView(scroll(p));
        animatePage(p);
        if (api.getPhotoUrl().isEmpty()) run(() -> {
            try { String ph = api.refreshPhotoUrl();
                Bitmap bmp = decodePhoto(ph);
                if (bmp != null) runUi(() -> { if (settingsPhoto != null && "Settings".equals(currentScreen)) settingsPhoto.setImageBitmap(bmp); });
            } catch (Exception ignored) { }
        });
    }

    // ---------- REFER & EARN (full screen, app ke andar) ----------
    private void showReferScreen() {
        shell("Profile");
        LinearLayout p = page();
        p.addView(eyebrow("REFER & EARN"));
        p.addView(bold("Partner Dashboard", 28, TEXT));
        p.addView(space(8));
        p.addView(txt("Doston ko apne link se jodo. Approved partner ko har sale par commission milta hai — sab yahin app me, website par jaane ki zaroorat nahi.", 13.5f, MUTED));
        p.addView(space(16));
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.addView(txt("Partner status check ho raha hai…", 14, MUTED));
        p.addView(box);
        content.addView(scroll(p));
        animatePage(p);
        loadPartner(box);
    }

    private void loadPartner(LinearLayout box) {
        run(() -> {
            try {
                JSONObject partner = api.partnerStatus();
                org.json.JSONArray history = null;
                if (partner != null) {
                    try { history = api.partnerWithdrawals(); } catch (Exception ignored) { }
                }
                final org.json.JSONArray hist = history;
                runUi(() -> renderPartner(box, partner, hist));
            } catch (Exception e) {
                runUi(() -> { box.removeAllViews();
                    box.addView(txt("Status load nahi hua. Internet check karke phir kholo.", 14, MUTED));
                    box.addView(space(12));
                    Button retry = primaryBtn("Phir Try Karo");
                    retry.setOnClickListener(v -> { box.removeAllViews(); box.addView(txt("Check ho raha hai…", 14, MUTED)); loadPartner(box); });
                    box.addView(retry, new LinearLayout.LayoutParams(-1, dp(50)));
                });
            }
        });
    }

    private void renderPartner(LinearLayout box, JSONObject partner, org.json.JSONArray history) {
        box.removeAllViews();
        if (partner == null) { renderPartnerApply(box); return; }
        String status = partner.optString("status", "pending");
        String code = partner.optString("partnerId", "");
        double wallet = partner.optDouble("walletBalance", 0);
        double earned = partner.optDouble("totalEarned", 0);
        int sales = partner.optInt("totalSalesCount", 0);
        int rate = partner.optInt("commissionPercentage", 20);
        String upi = "";
        JSONObject payout = partner.optJSONObject("payoutDetails");
        if (payout != null) upi = payout.optString("upiId", "");

        LinearLayout head = gradientCard();
        head.addView(eyebrow("PARTNER STATUS"));
        String statusHi = "approved".equalsIgnoreCase(status) ? "✓ Approved Partner"
                : "rejected".equalsIgnoreCase(status) ? "Application Reject Hui" : "⏳ Approval Pending Hai";
        head.addView(bold(statusHi, 22, Color.WHITE));
        if (!code.isEmpty()) head.addView(txt("Partner Code: " + code, 13, Color.rgb(203,213,235)));
        if (!"approved".equalsIgnoreCase(status))
            head.addView(txt("Approve hote hi referral link commission ke liye active ho jayega.", 12.5f, Color.rgb(203,213,235)));
        box.addView(head);
        box.addView(space(14));

        LinearLayout stats = card();
        stats.addView(statusLine("Total Sales", String.valueOf(sales)));
        stats.addView(divider());
        stats.addView(statusLine("Commission Earned", "₹" + inr((int) Math.round(earned))));
        stats.addView(divider());
        stats.addView(statusLine("Wallet Balance", "₹" + inr((int) Math.round(wallet))));
        stats.addView(divider());
        stats.addView(statusLine("Commission Rate", rate + "%"));
        box.addView(stats);
        box.addView(space(14));

        if (!code.isEmpty()) {
            String link = "https://stockscorcher.com/?ref=" + code;
            LinearLayout linkCard = card();
            linkCard.addView(bold("Tumhara Referral Link", 16, TEXT));
            linkCard.addView(space(8));
            TextView linkView = txt(link, 13, GOLD_D);
            linkView.setPadding(dp(14), dp(14), dp(14), dp(14));
            linkView.setBackground(round(CARD_2, 14));
            linkCard.addView(linkView);
            linkCard.addView(space(12));
            Button copy = primaryBtn("Link Copy Karo");
            copy.setOnClickListener(v -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("Stock Scorcher Referral", link));
                toast("Link copy ho gaya ✓");
            });
            linkCard.addView(copy, new LinearLayout.LayoutParams(-1, dp(50)));
            linkCard.addView(space(8));
            Button share = secondaryBtn("Share Karo");
            share.setGravity(Gravity.CENTER);
            share.setOnClickListener(v -> shareText("Stock market seekhna hai? Stock Scorcher ki free Day 1-3 classes mere link se try karo: " + link));
            linkCard.addView(share, new LinearLayout.LayoutParams(-1, dp(50)));
            box.addView(linkCard);
            box.addView(space(14));
        }

        if ("approved".equalsIgnoreCase(status)) {
            LinearLayout wCard = card();
            wCard.addView(bold("Commission Withdraw Karo", 16, TEXT));
            wCard.addView(space(6));
            wCard.addView(txt("Minimum withdrawal ₹500 hai. Request ke baad admin UPI par payout bhejega; reject hone par amount wallet me wapas aa jayega.", 12.5f, MUTED));
            wCard.addView(space(12));
            wCard.addView(fieldLabel("Amount ₹ (wallet: ₹" + inr((int) Math.round(wallet)) + ")"));
            EditText amount = input("Jaise 500");
            amount.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
            wCard.addView(amount, new LinearLayout.LayoutParams(-1, dp(54)));
            wCard.addView(space(12));
            wCard.addView(fieldLabel("UPI ID"));
            EditText upiInput = input("Jaise naam@okhdfcbank");
            upiInput.setText(upi);
            wCard.addView(upiInput, new LinearLayout.LayoutParams(-1, dp(54)));
            wCard.addView(space(14));
            Button withdraw = primaryBtn("Withdraw Request Bhejo");
            wCard.addView(withdraw, new LinearLayout.LayoutParams(-1, dp(52)));
            box.addView(wCard);
            box.addView(space(14));
            withdraw.setOnClickListener(v -> {
                double amt;
                try { amt = Double.parseDouble(amount.getText().toString().trim()); }
                catch (Exception e) { toast("Sahi amount likho"); return; }
                String upiId = upiInput.getText().toString().trim();
                if (amt < 500) { toast("Minimum withdrawal ₹500 hai"); return; }
                if (amt > wallet) { toast("Amount wallet balance se zyada hai"); return; }
                if (!upiId.matches("[\\w.\\-]{2,}@[a-zA-Z][a-zA-Z0-9.\\-]{1,}")) { toast("Sahi UPI ID likho"); return; }
                withdraw.setEnabled(false); withdraw.setText("Request ja rahi hai…");
                run(() -> {
                    try {
                        api.partnerWithdraw(amt, upiId);
                        runUi(() -> { toast("Withdraw request bhej di ✓"); loadPartner(box); });
                    } catch (Exception e) {
                        runUi(() -> { withdraw.setEnabled(true); withdraw.setText("Withdraw Request Bhejo");
                            message("Request nahi gayi", e.getMessage()); });
                    }
                });
            });
        }

        LinearLayout histCard = card();
        histCard.addView(bold("Withdrawal History", 16, TEXT));
        histCard.addView(space(8));
        if (history == null || history.length() == 0) {
            histCard.addView(txt("Abhi tak koi withdrawal request nahi hai.", 13, MUTED));
        } else {
            for (int i = 0; i < history.length(); i++) {
                JSONObject w = history.optJSONObject(i);
                if (w == null) continue;
                if (i > 0) histCard.addView(divider());
                String st = w.optString("status", "pending");
                String stHi = "paid".equalsIgnoreCase(st) ? "✓ Paid"
                        : "rejected".equalsIgnoreCase(st) ? "✕ Rejected (wallet me wapas)" : "⏳ Pending";
                histCard.addView(statusLine("₹" + inr((int) Math.round(w.optDouble("amount", 0))), stHi));
                String when = w.optString("requestedAt", "");
                if (when.length() >= 10) histCard.addView(txt(when.substring(0, 10), 11.5f, MUTED));
            }
        }
        box.addView(histCard);
        box.addView(space(16));
    }

    private void renderPartnerApply(LinearLayout box) {
        LinearLayout intro = gradientCard();
        intro.addView(bold("Partner Bano, Commission Kamao", 20, Color.WHITE));
        intro.addView(space(6));
        intro.addView(txt("Application bharo, admin approve karega. Phir tumhara referral link yahin milega aur har sale par commission wallet me aayega.", 13, Color.rgb(203,213,235)));
        box.addView(intro);
        box.addView(space(14));
        LinearLayout form = card();
        form.addView(fieldLabel("Poora naam"));
        EditText name = input("Tumhara naam"); name.setText(displayName());
        form.addView(name, new LinearLayout.LayoutParams(-1, dp(54)));
        form.addView(space(12));
        form.addView(fieldLabel("Phone / WhatsApp number"));
        EditText phone = input("Jaise 9876543210");
        phone.setInputType(InputType.TYPE_CLASS_PHONE);
        form.addView(phone, new LinearLayout.LayoutParams(-1, dp(54)));
        form.addView(space(12));
        form.addView(fieldLabel("Tum kaise promote karoge?"));
        EditText method = input("Jaise Instagram Reels"); method.setText("Instagram Reels");
        form.addView(method, new LinearLayout.LayoutParams(-1, dp(54)));
        form.addView(space(12));
        form.addView(fieldLabel("Payout UPI ID"));
        EditText upi = input("Jaise naam@okhdfcbank");
        form.addView(upi, new LinearLayout.LayoutParams(-1, dp(54)));
        form.addView(space(16));
        Button apply = primaryBtn("Partner Application Bhejo");
        form.addView(apply, new LinearLayout.LayoutParams(-1, dp(52)));
        box.addView(form);
        box.addView(space(16));
        apply.setOnClickListener(v -> {
            String n = name.getText().toString().trim();
            String ph = phone.getText().toString().trim();
            String me = method.getText().toString().trim();
            String up = upi.getText().toString().trim();
            if (n.length() < 2) { toast("Naam likho"); return; }
            if (!ph.matches("[+\\d][\\d\\s-]{9,14}")) { toast("Sahi phone number likho"); return; }
            if (!up.matches("[\\w.\\-]{2,}@[a-zA-Z][a-zA-Z0-9.\\-]{1,}")) { toast("Sahi UPI ID likho"); return; }
            apply.setEnabled(false); apply.setText("Application ja rahi hai…");
            run(() -> {
                try {
                    api.partnerApply(n, ph, me.isEmpty() ? "Instagram Reels" : me, up);
                    runUi(() -> { toast("Application bhej di ✓"); loadPartner(box); });
                } catch (Exception e) {
                    runUi(() -> { apply.setEnabled(true); apply.setText("Partner Application Bhejo");
                        message("Application nahi gayi", e.getMessage()); });
                }
            });
        });
    }

    // ---------- BLOG ----------
    private void showBlog() { navigate("Blog", true); }
    private void showBlogScreen() {
        shell("Home");
        tab = "Blog";
        LinearLayout p = page();
        p.addView(eyebrow("STOCK SCORCHER BLOG"));
        p.addView(bold("Seekhne wale\nArticles", 28, TEXT));
        p.addView(space(6));
        p.addView(txt("Beginners ke liye asaan Hindi me — roz kuch naya seekho.", 14, MUTED));
        p.addView(space(16));
        LinearLayout loading = loadingRow("Articles load ho rahe hain…");
        p.addView(loading);
        content.addView(scroll(p));
        animatePage(p);
        run(() -> {
            try {
                org.json.JSONArray blogs = api.getFirestoreCollection("blogs");
                runUi(() -> {
                    p.removeView(loading);
                    if (blogs.length() == 0) {
                        p.addView(txt("Abhi articles aa rahe hain. Website par blog dekho.", 14, MUTED));
                        return;
                    }
                    for (int i = 0; i < blogs.length(); i++) {
                        JSONObject doc = blogs.optJSONObject(i);
                        if (doc == null) continue;
                        String t = ApiClient.fieldString(doc, "title");
                        String cat = ApiClient.fieldString(doc, "category");
                        String desc = ApiClient.fieldString(doc, "excerpt");
                        if (desc.isEmpty()) desc = ApiClient.fieldString(doc, "description").replaceAll("<[^>]*>", "");
                        if (desc.length() > 160) desc = desc.substring(0, 160) + "…";
                        LinearLayout c = card();
                        c.addView(chip((cat.isEmpty() ? "LEARNING" : cat).toUpperCase(), GOLD, CARD_2));
                        c.addView(space(10));
                        c.addView(bold(t.isEmpty() ? "Stock Market Article" : t, 18, TEXT));
                        if (!desc.isEmpty()) { c.addView(space(6)); c.addView(txt(desc, 13, MUTED)); }
                        c.addView(space(10));
                        c.addView(txt("Poora padho  →", 13, GOLD));
                        final String at = t.isEmpty() ? "Stock Market Article" : t;
                        String bodyHtml = ApiClient.fieldString(doc, "content");
                        if (bodyHtml.isEmpty()) bodyHtml = ApiClient.fieldString(doc, "body");
                        if (bodyHtml.isEmpty()) bodyHtml = desc;
                        final String ah = bodyHtml;
                        c.setOnClickListener(v -> { articleTitle = at; articleHtml = ah; navigate("Article", true); });
                        p.addView(c);
                        p.addView(space(12));
                    }
                });
            } catch (Exception e) {
                runUi(() -> { loading.removeAllViews(); loading.addView(txt("Articles load nahi hue. Dobara try karo.",13,MUTED)); });
            }
        });
    }


    // ---------- In-app learning (no website redirect) ----------
    private void openLesson(int day) {
        if (day <= 3) { showTab("Free"); return; }
        toast("Lesson load ho raha hai…");
        run(() -> {
            try {
                org.json.JSONArray mods = api.getFirestoreCollection("modules");
                String title = "", video = "";
                for (int i = 0; i < mods.length(); i++) {
                    JSONObject d = mods.optJSONObject(i); if (d == null) continue;
                    if (String.valueOf(day).equals(ApiClient.fieldString(d, "day"))) {
                        title = ApiClient.fieldString(d, "title"); video = ApiClient.fieldString(d, "video"); break;
                    }
                }
                final String t = title, v = video;
                runUi(() -> {
                    if (v.isEmpty()) message("Lesson abhi nahi khula",
                        "Ye lesson course access ke baad app me hi chalega. Pehle Free Day 1-3 se shuru karo.");
                    else { watchTitle = t.isEmpty() ? ("Day " + day) : t; watchUrl = v; navigate("Watch", true); }
                });
            } catch (Exception e) {
                runUi(() -> message("Lesson abhi nahi khula",
                    "Ye lesson course access ke baad app me hi chalega. Pehle Free Day 1-3 se shuru karo."));
            }
        });
    }
    private void loadFreeState(LinearLayout box) {
        box.removeAllViews();
        TextView loading = txt("Free class status check ho raha hai…", 13.5f, MUTED);
        loading.setGravity(Gravity.CENTER); box.addView(loading);
        run(() -> {
            try {
                JSONObject st = api.freeClassStatus();
                JSONObject req = st.optJSONObject("request");
                String status = req == null ? "" : req.optString("status", "").toLowerCase();
                if ("approved".equals(status)) {
                    JSONObject vids = api.freeClassVideos();
                    org.json.JSONArray arr = vids.optJSONArray("videos");
                    runUi(() -> {
                        box.removeAllViews();
                        box.addView(chip("✓ APPROVED — VIDEO APP ME DEKHO", Color.BLACK, GREEN));
                        box.addView(space(12));
                        if (arr == null || arr.length() == 0) {
                            box.addView(txt("Videos taiyaar ho rahe hain, thodi der me phir dekho.", 13.5f, MUTED)); return;
                        }
                        for (int i = 0; i < arr.length(); i++) {
                            JSONObject v = arr.optJSONObject(i); if (v == null) continue;
                            final String t = "Day " + v.optInt("day") + " — " + v.optString("title");
                            final String url = v.optString("video");
                            Button b = primaryBtn("▶  " + t);
                            b.setOnClickListener(x -> { watchTitle = t; watchUrl = url; navigate("Watch", true); });
                            box.addView(b, new LinearLayout.LayoutParams(-1, dp(54)));
                            box.addView(space(10));
                        }
                    });
                } else if ("pending".equals(status)) {
                    runUi(() -> { box.removeAllViews();
                        box.addView(chip("⏳ REQUEST PENDING", Color.BLACK, GOLD)); box.addView(space(10));
                        box.addView(txt("Tumhari request mil gayi hai. Approval ke baad videos yahi app me khul jayengi.", 13.5f, MUTED)); });
                } else {
                    runUi(() -> { box.removeAllViews();
                        Button b = primaryBtn("Free Classes ke liye Request Bhejo  →");
                        b.setOnClickListener(x -> {
                            b.setEnabled(false); b.setText("Request ja rahi hai…");
                            run(() -> { try { api.requestFreeClasses(); runUi(() -> loadFreeState(box)); }
                                catch (Exception e) { runUi(() -> { b.setEnabled(true);
                                    b.setText("Free Classes ke liye Request Bhejo  →");
                                    message("Request nahi gayi", e.getMessage()); }); } });
                        });
                        box.addView(b, new LinearLayout.LayoutParams(-1, dp(54))); });
                }
            } catch (Exception e) {
                runUi(() -> { box.removeAllViews();
                    box.addView(txt("Status load nahi hua, net check karke phir kholo.", 13.5f, MUTED)); });
            }
        });
    }
    private String youtubeId(String url) {
        if (url == null) return "";
        java.util.regex.Matcher m = java.util.regex.Pattern
            .compile("(?:v=|youtu\\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})").matcher(url);
        return m.find() ? m.group(1) : "";
    }
    private void showWatch() {
        shell("Free"); tab = "Watch";
        LinearLayout p = page();
        p.addView(eyebrow("APP ME VIDEO")); p.addView(bold(watchTitle, 22, TEXT)); p.addView(space(14));
        WebView web = new WebView(this);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true); ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false); ws.setLoadWithOverviewMode(true); ws.setUseWideViewPort(true);
        web.setWebChromeClient(new WebChromeClient());
        String id = youtubeId(watchUrl);
        if (!id.isEmpty()) web.loadDataWithBaseURL("https://www.youtube.com",
            "<html><body style='margin:0;background:#000'><iframe width='100%' height='100%' src='https://www.youtube.com/embed/"
            + id + "?rel=0&playsinline=1' frameborder='0' allowfullscreen></iframe></body></html>", "text/html", "utf-8", null);
        else web.loadUrl(watchUrl);
        LinearLayout.LayoutParams wl = new LinearLayout.LayoutParams(-1, dp(230));
        p.addView(web, wl); p.addView(space(16));
        p.addView(txt("Video dekhne ke baad My Learning me lesson complete mark karo, phir quiz khelo.", 13.5f, MUTED));
        p.addView(space(14));
        Button quiz = primaryBtn("Revision Quiz Khelo  →"); quiz.setOnClickListener(v -> navigate("Quiz", true));
        p.addView(quiz, new LinearLayout.LayoutParams(-1, dp(52))); p.addView(space(10));
        Button notes = secondaryBtn("Notes Padho"); notes.setGravity(Gravity.CENTER);
        notes.setOnClickListener(v -> navigate("Notes", true));
        p.addView(notes, new LinearLayout.LayoutParams(-1, dp(50)));
        content.addView(scroll(p)); animatePage(p);
    }
    private static final String[][] QUIZ = {
        {"Support level ka matlab kya hai?","Jahan price ruk kar upar mud sakta hai","Jahan price hamesha girta hai","Broker ka office","0"},
        {"Stop loss kyun lagate hain?","Nuksaan chhota rakhne ke liye","Profit guarantee ke liye","Tax bachane ke liye","0"},
        {"Green candle kya batati hai?","Close, open se upar hua","Market band hai","Kal price badhega pakka","0"},
        {"Demat account kis kaam aata hai?","Shares electronic roop me rakhne ke liye","Loan lene ke liye","Cash nikalne ke liye","0"},
        {"Position size ka matlab?","Ek trade me kitna paisa/risk lena hai","Phone ka size","Chart ka rang","0"},
        {"Resistance level par kya hota hai?","Price ko upar jaane me rukawat mil sakti hai","Price pakka upar jata hai","Market band ho jata hai","0"},
        {"Beginner ko pehle kya karna chahiye?","Seekhna aur paper trading practice","Udhar lekar trade","Tip par paisa lagana","0"},
        {"Risk management ka pehla rule?","Ek trade me chhota hissa hi risk karo","Saara paisa ek trade me","Loss chhupao","0"},
        {"Trading journal kyun likhte hain?","Galtiyan samajhkar sudharne ke liye","Dikhane ke liye","Broker ko bhejne ke liye","0"},
        {"Koi return guarantee de to?","Savdhaan raho, guarantee hoti nahi","Turant paisa do","Dost ko bhi bulao","0"}};
    private void showQuiz() {
        shell("Courses"); tab = "Quiz";
        LinearLayout p = page();
        p.addView(eyebrow("REVISION QUIZ")); p.addView(bold("Seekha hua test karo", 26, TEXT));
        p.addView(space(6));
        if (quizIndex >= QUIZ.length) {
            LinearLayout c = card();
            c.addView(bold("Score: " + quizScore + " / " + QUIZ.length, 26, TEXT)); c.addView(space(8));
            c.addView(txt(quizScore >= 8 ? "Bahut badhiya! Basics pakke ho rahe hain." :
                quizScore >= 5 ? "Achha hai, notes padhkar phir try karo." :
                "Koi baat nahi, Free Day 1-3 phir dekho aur dobara khelo.", 14, MUTED));
            c.addView(space(14));
            Button again = primaryBtn("Phir se Khelo");
            again.setOnClickListener(v -> { quizIndex = 0; quizScore = 0; quizAnswered = false; showQuiz(); });
            c.addView(again, new LinearLayout.LayoutParams(-1, dp(52)));
            p.addView(c); content.addView(scroll(p)); animatePage(p); return;
        }
        p.addView(txt("Sawal " + (quizIndex + 1) + " / " + QUIZ.length + "   •   Score " + quizScore, 13, MUTED));
        p.addView(space(12)); p.addView(progressBar(quizIndex * 100 / QUIZ.length)); p.addView(space(16));
        String[] q = QUIZ[quizIndex];
        LinearLayout c = card(); c.addView(bold(q[0], 19, TEXT)); c.addView(space(14));
        TextView explain = txt("", 13.5f, MUTED);
        for (int i = 1; i <= 3; i++) {
            final int opt = i;
            Button b = secondaryBtn(q[i]); b.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
            b.setOnClickListener(v -> {
                if (quizAnswered) return; quizAnswered = true;
                boolean right = opt == 1;
                if (right) quizScore++;
                b.setBackground(round(right ? GREEN : RED, 14)); b.setTextColor(Color.WHITE);
                explain.setText(right ? "✓ Sahi jawab!" : "✗ Galat. Sahi jawab: " + q[1]);
            });
            c.addView(b, new LinearLayout.LayoutParams(-1, dp(54))); c.addView(space(10));
        }
        c.addView(explain); c.addView(space(12));
        Button next = primaryBtn(quizIndex == QUIZ.length - 1 ? "Result Dekho  →" : "Agla Sawal  →");
        next.setOnClickListener(v -> { if (!quizAnswered) { toast("Pehle jawab chuno"); return; }
            quizIndex++; quizAnswered = false; showQuiz(); });
        c.addView(next, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(c); content.addView(scroll(p)); animatePage(p);
    }

    // ---------- Loading indicator (screen kabhi blank nahi dikhti) ----------
    private LinearLayout loadingRow(String text) {
        LinearLayout row = hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(16), dp(14), dp(16), dp(14));
        row.setBackground(glassBg(18, CARD, STROKE));
        ProgressBar bar = new ProgressBar(this);
        bar.setIndeterminate(true);
        row.addView(bar, new LinearLayout.LayoutParams(dp(28), dp(28)));
        TextView t = txt(text, 14, MUTED); t.setPadding(dp(14), 0, 0, 0);
        row.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        return row;
    }

    // ---------- LIVE CLASS (Firestore liveClasses + liveSessions) ----------
    private static class LiveClass {
        String title = "", desc = "", date = "", time = "", link = "", speaker = "";
        long at = 0L;
    }
    private static class LiveResult {
        final java.util.List<LiveClass> list = new java.util.ArrayList<>();
        boolean denied = false, failed = false;
    }
    private long parseLiveAt(String date, String time) {
        String[] fmts = {"yyyy-MM-dd HH:mm", "yyyy-MM-dd hh:mm a", "yyyy-MM-dd h:mm a", "dd-MM-yyyy HH:mm", "yyyy-MM-dd"};
        String both = (date + " " + time).trim();
        for (String f : fmts) {
            try {
                java.text.SimpleDateFormat sdf = new SimpleDateFormat(f, Locale.ENGLISH);
                sdf.setLenient(false);
                java.util.Date d = sdf.parse(f.contains("HH") || f.contains("hh") || f.contains("h:") ? both : date);
                if (d != null) return d.getTime();
            } catch (Exception ignored) { }
        }
        return 0L;
    }
    private LiveResult fetchLiveClasses() {
        LiveResult res = new LiveResult();
        java.util.Set<String> seen = new java.util.HashSet<>();
        int ok = 0, denied = 0, failed = 0;
        for (String coll : new String[]{"liveClasses", "liveSessions"}) {
            try {
                JSONArray docs = api.getFirestoreCollection(coll);
                ok++;
                for (int i = 0; i < docs.length(); i++) {
                    JSONObject doc = docs.optJSONObject(i);
                    if (doc == null) continue;
                    LiveClass lc = new LiveClass();
                    lc.title = safe(ApiClient.fieldString(doc, "title"), "Live Doubt Session");
                    lc.desc = ApiClient.fieldString(doc, "description");
                    lc.date = ApiClient.fieldString(doc, "date");
                    lc.time = ApiClient.fieldString(doc, "time");
                    lc.link = ApiClient.fieldString(doc, "link");
                    if (lc.link.isEmpty()) lc.link = ApiClient.fieldString(doc, "meetingLink");
                    if (lc.link.isEmpty()) lc.link = ApiClient.fieldString(doc, "joinLink");
                    if (lc.link.isEmpty()) lc.link = ApiClient.fieldString(doc, "url");
                    lc.speaker = ApiClient.fieldString(doc, "speaker");
                    if (lc.speaker.isEmpty()) lc.speaker = ApiClient.fieldString(doc, "host");
                    lc.at = parseLiveAt(lc.date, lc.time);
                    String key = (lc.title + "|" + lc.date + "|" + lc.time).toLowerCase(Locale.ENGLISH);
                    if (seen.add(key)) res.list.add(lc);
                }
            } catch (Exception e) {
                String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ENGLISH);
                if (m.contains("permission") || m.contains("403") || m.contains("denied")) denied++;
                else failed++;
            }
        }
        long now = System.currentTimeMillis();
        java.util.Collections.sort(res.list, (a, b) -> {
            boolean aPast = a.at > 0 && a.at < now, bPast = b.at > 0 && b.at < now;
            if (aPast != bPast) return aPast ? 1 : -1;
            if (a.at == 0 && b.at == 0) return 0;
            if (a.at == 0) return 1;
            if (b.at == 0) return -1;
            return aPast ? Long.compare(b.at, a.at) : Long.compare(a.at, b.at);
        });
        res.denied = ok == 0 && denied > 0;
        res.failed = ok == 0 && denied == 0 && failed > 0;
        return res;
    }
    private String liveWhenText(LiveClass lc) {
        String dateTxt = lc.date;
        try {
            java.util.Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.ENGLISH).parse(lc.date);
            if (d != null) dateTxt = new SimpleDateFormat("EEE, dd MMM yyyy", Locale.ENGLISH).format(d);
        } catch (Exception ignored) { }
        String base = (dateTxt.isEmpty() ? "Date jald batayenge" : dateTxt)
                + (lc.time.isEmpty() ? "" : "  •  " + lc.time);
        if (lc.at <= 0) return base;
        long diff = lc.at - System.currentTimeMillis();
        if (diff < 0) return base + "  •  ho chuki hai";
        long mins = diff / 60000L;
        if (mins < 60) return base + "  •  " + Math.max(1, mins) + " minute me shuru";
        if (mins < 1440) return base + "  •  lagbhag " + (mins / 60) + " ghante baad";
        long days = mins / 1440;
        return base + "  •  " + (days == 1 ? "kal" : days + " din baad");
    }
    private View liveClassPreviewCard() {
        LinearLayout c = gradientCard();
        LinearLayout top = hRow(); top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(chip("🔴 LIVE CLASS", Color.WHITE, RED));
        TextView when = txt("check ho raha hai…", 11.5f, Color.rgb(253,224,71));
        when.setGravity(Gravity.END);
        top.addView(when, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(top); c.addView(space(10));
        TextView title = bold("Live Doubt Session", 19, Color.WHITE); c.addView(title);
        c.addView(space(4));
        TextView sub = txt("Agli live class ka time yahi dikhega.", 13, Color.rgb(203,213,235)); c.addView(sub);
        c.addView(space(14));
        LinearLayout btns = hRow();
        Button open = primaryBtn("Live Class Dekho  →");
        open.setOnClickListener(v -> navigate("Live", true));
        btns.addView(open, halfLp(false));
        Button doubt = secondaryBtn("Doubt Poochho"); doubt.setGravity(Gravity.CENTER);
        doubt.setOnClickListener(v -> navigate("Doubt", true));
        btns.addView(doubt, halfLp(true));
        c.addView(btns);
        // Lazy load: Home pehle turant khulta hai, live data baad me aata hai.
        c.postDelayed(() -> {
            if (!c.isAttachedToWindow()) return; // user aage badh gaya, fetch cancel
            run(() -> {
                LiveResult res = fetchLiveClasses();
                runUi(() -> {
                    if (!c.isAttachedToWindow()) return;
                    long now = System.currentTimeMillis();
                    LiveClass next = null;
                    for (LiveClass lc : res.list) if (lc.at == 0 || lc.at >= now) { next = lc; break; }
                    if (next != null) {
                        title.setText(next.title);
                        sub.setText(liveWhenText(next));
                        when.setText(next.at > 0 && next.at - now < 3600000L ? "jald shuru!" : "upcoming");
                    } else if (res.denied) {
                        sub.setText("Live doubt sessions course / membership students ke liye hain.");
                        when.setText("students ke liye");
                    } else if (res.failed) {
                        sub.setText("Abhi time load nahi hua — net check karke Live Class page kholo.");
                        when.setText("");
                    } else {
                        sub.setText("Abhi koi live class schedule nahi hai. Nayi class schedule hote hi yahi dikhegi.");
                        when.setText("jald aayegi");
                    }
                });
            });
        }, 700);
        return c;
    }
    private void showLiveScreen() {
        shell("Courses"); tab = "Live";
        LinearLayout p = page();
        p.addView(eyebrow("🔴 LIVE DOUBT SESSION")); p.addView(bold("Live Class", 28, TEXT));
        p.addView(txt("Agli live class ka time aur join link yahi milega. Class se pehle apna doubt bhej do, jawab live session me milega.", 14, MUTED));
        p.addView(space(16));
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
        box.addView(loadingRow("Live class ka time check ho raha hai…"));
        p.addView(box); p.addView(space(16));
        Button doubt = primaryBtn("?  Apna Doubt Bhejo");
        doubt.setOnClickListener(v -> navigate("Doubt", true));
        p.addView(doubt, new LinearLayout.LayoutParams(-1, dp(52)));
        content.addView(scroll(p)); animatePage(p);
        run(() -> {
            LiveResult res = fetchLiveClasses();
            runUi(() -> {
                if (!"Live".equals(currentScreen)) return;
                box.removeAllViews();
                if (res.denied) {
                    LinearLayout c = card();
                    c.addView(bold("Ye students ke liye hai", 18, TEXT)); c.addView(space(6));
                    c.addView(txt("Live doubt sessions course / membership students ke liye hote hain. Pehle Free Day 1-3 classes se shuru karo, phir course lekar live session join karo.", 14, MUTED));
                    c.addView(space(14));
                    Button b = primaryBtn("Courses Dekho  →"); b.setOnClickListener(v -> showTab("Courses"));
                    c.addView(b, new LinearLayout.LayoutParams(-1, dp(50)));
                    box.addView(c); return;
                }
                if (res.failed) {
                    LinearLayout c = card();
                    c.addView(bold("Time load nahi hua", 18, TEXT)); c.addView(space(6));
                    c.addView(txt("Net check karo aur phir try karo. Tab tak apna doubt bhej do.", 14, MUTED));
                    c.addView(space(14));
                    Button b = primaryBtn("Phir Try Karo"); b.setOnClickListener(v -> showLiveScreen());
                    c.addView(b, new LinearLayout.LayoutParams(-1, dp(50)));
                    box.addView(c); return;
                }
                if (res.list.isEmpty()) {
                    LinearLayout c = card();
                    c.addView(chip("UPCOMING", Color.BLACK, GOLD)); c.addView(space(10));
                    c.addView(bold("Abhi koi live class schedule nahi hai", 18, TEXT)); c.addView(space(6));
                    c.addView(txt("Nayi live class schedule hote hi uska time aur join link yahi dikhega. Tab tak Free Day 1-3 classes aur Aaj ka Sawal se practice karo.", 14, MUTED));
                    c.addView(space(14));
                    Button b = primaryBtn("Free Classes Dekho  →"); b.setOnClickListener(v -> showTab("Free"));
                    c.addView(b, new LinearLayout.LayoutParams(-1, dp(50)));
                    box.addView(c); return;
                }
                long now = System.currentTimeMillis();
                for (LiveClass lc : res.list) {
                    boolean past = lc.at > 0 && lc.at < now;
                    LinearLayout c = card();
                    c.addView(chip(past ? "✓ COMPLETED" : "🔴 LIVE / UPCOMING",
                            past ? MUTED : Color.WHITE, past ? CARD_2 : RED));
                    c.addView(space(10));
                    c.addView(bold(lc.title, 19, TEXT)); c.addView(space(4));
                    if (!lc.desc.isEmpty()) { c.addView(txt(lc.desc, 13.5f, MUTED)); c.addView(space(6)); }
                    c.addView(txt("🗓  " + liveWhenText(lc), 14, TEXT));
                    if (!lc.speaker.isEmpty()) { c.addView(space(4)); c.addView(txt("Speaker: " + lc.speaker, 13, MUTED)); }
                    c.addView(space(14));
                    if (!past && !lc.link.isEmpty()) {
                        Button join = primaryBtn("▶  Live Class Join Karo");
                        join.setOnClickListener(v -> openUrl(lc.link));
                        c.addView(join, new LinearLayout.LayoutParams(-1, dp(52)));
                    } else if (!past) {
                        c.addView(txt("Join link class se pehle yahi aayega.", 13, MUTED));
                    } else {
                        c.addView(txt("Ye class ho chuki hai. Agli class ka time upar dikhega.", 13, MUTED));
                    }
                    box.addView(c); box.addView(space(14));
                }
            });
        });
    }

    // ---------- DOUBT (in-app form -> WhatsApp) ----------
    private void showDoubtScreen() {
        shell("Home"); tab = "Doubt";
        LinearLayout p = page();
        p.addView(eyebrow("DOUBT SESSION")); p.addView(bold("Doubt Poochho", 28, TEXT));
        p.addView(txt("Apna sawal yahi likho aur WhatsApp par bhejo. Jawab wahi milega — education ke liye, koi tip ya return promise nahi.", 14, MUTED));
        p.addView(space(16));
        LinearLayout c = card();
        c.addView(fieldLabel("Topic chuno (optional)"));
        String[] topics = {"Basics", "Chart", "Risk", "Course", "Payment", "App"};
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false); hs.setClipToPadding(false);
        LinearLayout trow = new LinearLayout(this); trow.setOrientation(LinearLayout.HORIZONTAL);
        trow.setPadding(0, dp(2), dp(16), dp(6));
        EditText doubt = input("Apna doubt asaan shabdon me likho…");
        doubt.setSingleLine(false);
        doubt.setGravity(Gravity.TOP | Gravity.START);
        doubt.setPadding(dp(16), dp(14), dp(16), dp(14));
        doubt.setMinLines(5);
        doubt.setText(prefs().getString("doubt_draft", ""));
        for (String topic : topics) {
            TextView chip = bold(topic, 13, TEXT); chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(16), dp(10), dp(16), dp(10));
            chip.setBackground(roundStroke(CARD_2, 22, STROKE));
            chip.setOnClickListener(v -> {
                String cur = doubt.getText().toString().trim();
                doubt.setText("[" + topic + "] " + cur.replaceFirst("^\\[[^]]+]\\s*", ""));
                doubt.setSelection(doubt.length());
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
            lp.setMargins(0, 0, dp(8), 0); trow.addView(chip, lp);
        }
        hs.addView(trow); c.addView(hs); c.addView(space(12));
        c.addView(fieldLabel("Tumhara doubt"));
        c.addView(doubt, new LinearLayout.LayoutParams(-1, dp(140)));
        doubt.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int cc) { }
            public void onTextChanged(CharSequence s, int a, int b, int cc) {
                prefs().edit().putString("doubt_draft", s.toString()).apply();
            }
            public void afterTextChanged(Editable s) { }
        });
        c.addView(space(8));
        c.addView(txt("Naam: " + displayName() + "  •  " + api.getEmail(), 12.5f, MUTED));
        c.addView(space(16));
        Button send = primaryBtn("✆  WhatsApp Par Doubt Bhejo");
        send.setOnClickListener(v -> {
            String q = doubt.getText().toString().trim();
            if (q.length() < 5) { toast("Pehle apna doubt likho"); return; }
            String msg = "Namaste, mera naam " + displayName() + " hai (" + api.getEmail() + ").\nMera doubt: " + q;
            openUrl(WHATSAPP_URL + "?text=" + Uri.encode(msg));
        });
        c.addView(send, new LinearLayout.LayoutParams(-1, dp(54))); c.addView(space(10));
        Button copy = secondaryBtn("Doubt Copy Karo"); copy.setGravity(Gravity.CENTER);
        copy.setOnClickListener(v -> {
            String q = doubt.getText().toString().trim();
            if (q.isEmpty()) { toast("Pehle doubt likho"); return; }
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Stock Scorcher Doubt", q));
            toast("Copy ho gaya ✓");
        });
        c.addView(copy, new LinearLayout.LayoutParams(-1, dp(50)));
        p.addView(c); p.addView(space(14));
        p.addView(menuRow("🔴", "Live Class", "Doubt live session me bhi pooch sakte ho", () -> navigate("Live", true)));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- AAJ KA SAWAL (daily one question) ----------
    private static final String[][] DAILY_Q = {
        {"Support level ka matlab kya hai?","Jahan price ruk kar upar mud sakta hai","Jahan price hamesha girta hai","Broker ka office","Support wo area hai jahan kharidne wale active hote hain, price wahan ruk sakta hai."},
        {"Stop loss kyun lagate hain?","Nuksaan chhota rakhne ke liye","Profit guarantee ke liye","Tax bachane ke liye","Stop loss galat trade me nuksaan pehle se tay seema me rakhta hai."},
        {"Green candle kya batati hai?","Close, open se upar hua","Kal price pakka badhega","Market band hai","Green candle sirf us samay ki kahani hai, kal ki guarantee nahi."},
        {"Demat account kis kaam aata hai?","Shares electronic roop me rakhne ke liye","Loan lene ke liye","Cash nikalne ke liye","Demat me shares surakshit electronic roop me rehte hain."},
        {"Position size ka matlab?","Ek trade me kitna paisa/risk lena hai","Phone ka size","Chart ka rang","Position size sahi ho to ek galti poora paisa nahi khaati."},
        {"Resistance par kya hota hai?","Price ko upar jaane me rukawat mil sakti hai","Price pakka upar jata hai","Market band ho jata hai","Resistance par bechne wale active ho sakte hain."},
        {"Beginner ko pehle kya karna chahiye?","Seekhna aur paper trading practice","Udhar lekar trade","Tip par paisa lagana","Pehle seekho, practice karo, phir chhote se shuru karo."},
        {"Risk management ka pehla rule?","Ek trade me chhota hissa hi risk karo","Saara paisa ek trade me","Loss chhupao","Chhota risk hi lambe samay tak game me rakhta hai."},
        {"Trading journal kyun likhte hain?","Galtiyan samajhkar sudharne ke liye","Dikhane ke liye","Broker ko bhejne ke liye","Journal se pata chalta hai galti kahan repeat ho rahi hai."},
        {"Koi return guarantee de to?","Savdhaan raho, guarantee hoti nahi","Turant paisa do","Dost ko bhi bulao","Market me koi return guarantee nahi de sakta."},
        {"Limit order ka matlab?","Tumhare tay price par hi order lagega","Turant kisi bhi price par","Order cancel ho jayega","Limit order price control deta hai, par fill hona pakka nahi."},
        {"Trend upar hai to kya samjhein?","Price aam taur par upar ki disha me hai","Har din price badhega hi","Risk khatm ho gaya","Uptrend me bhi girawat aati hai, risk hamesha rehta hai."},
        {"Paper trading kya hai?","Bina asli paisa practice karna","Paper par chart banana","News padhna","Paper trading se bina nuksaan ke practice hoti hai."},
        {"Ek candle dekhkar faisla lena chahiye?","Nahi, poora chart aur trend dekho","Haan, turant","Sirf rang dekho","Ek candle kaafi nahi — context, trend aur risk dekho."}};
    private long todayEpochDay() { return System.currentTimeMillis() / 86400000L; }
    private View dailyQuestionCard() {
        long today = todayEpochDay();
        int idx = (int) (today % DAILY_Q.length);
        String[] q = DAILY_Q[idx];
        int[][] orders = {{0,1,2},{1,0,2},{1,2,0},{2,0,1}};
        int[] order = orders[(int) (today % orders.length)];
        boolean answered = prefs().getLong("daily_q_day", -1) == today;
        int chosen = prefs().getInt("daily_q_choice", -1);
        LinearLayout c = card();
        c.setBackground(glassBg(24, darkMode ? Color.rgb(42,32,8) : Color.rgb(255,247,224), GOLD));
        LinearLayout top = hRow(); top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(chip("☀ AAJ KA SAWAL", Color.BLACK, GOLD));
        TextView streak = txt("🔥 " + prefs().getInt("daily_q_streak", 0) + " din sahi streak", 11.5f, MUTED);
        streak.setGravity(Gravity.END);
        top.addView(streak, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(top); c.addView(space(10));
        c.addView(bold(q[0], 18, TEXT)); c.addView(space(12));
        TextView explain = txt("", 13.5f, MUTED);
        java.util.List<Button> btns = new java.util.ArrayList<>();
        for (int pos = 0; pos < 3; pos++) {
            final int opt = order[pos]; // 0 = sahi jawab
            Button b = secondaryBtn(q[1 + opt]);
            b.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
            if (answered) {
                if (opt == 0) { b.setBackground(round(GREEN, 14)); b.setTextColor(Color.WHITE); }
                else if (opt == chosen) { b.setBackground(round(RED, 14)); b.setTextColor(Color.WHITE); }
            }
            b.setOnClickListener(v -> {
                if (prefs().getLong("daily_q_day", -1) == today) return;
                boolean right = opt == 0;
                SharedPreferences.Editor ed = prefs().edit()
                        .putLong("daily_q_day", today).putInt("daily_q_choice", opt);
                if (right) {
                    long last = prefs().getLong("daily_q_last_correct", -1);
                    int st = last == today - 1 ? prefs().getInt("daily_q_streak", 0) + 1 : 1;
                    ed.putInt("daily_q_streak", st).putLong("daily_q_last_correct", today);
                    streak.setText("🔥 " + st + " din sahi streak");
                } else {
                    ed.putInt("daily_q_streak", 0);
                    streak.setText("🔥 0 din sahi streak");
                }
                ed.apply();
                for (int i = 0; i < btns.size(); i++) {
                    int o = order[i];
                    if (o == 0) { btns.get(i).setBackground(round(GREEN, 14)); btns.get(i).setTextColor(Color.WHITE); }
                    else if (o == opt) { btns.get(i).setBackground(round(RED, 14)); btns.get(i).setTextColor(Color.WHITE); }
                }
                explain.setText((right ? "✓ Sahi jawab! " : "✗ Galat. ") + q[4] + "\nKal naya sawal aayega.");
            });
            btns.add(b);
            c.addView(b, new LinearLayout.LayoutParams(-1, dp(52))); c.addView(space(8));
        }
        if (answered) explain.setText((chosen == 0 ? "✓ Sahi jawab diya tha! " : "✗ Sahi jawab upar hare rang me hai. ")
                + q[4] + "\nKal naya sawal aayega.");
        c.addView(explain);
        return c;
    }
    private void showDailyQuestionScreen() {
        shell("Home"); tab = "DailyQuestion";
        LinearLayout p = page();
        p.addView(eyebrow("ROZ EK SAWAL")); p.addView(bold("Aaj ka Sawal", 28, TEXT));
        p.addView(txt("Roz ek chhota sawal — sahi jawab par streak badhegi. Seekhna aadat banta hai.", 14, MUTED));
        p.addView(space(16));
        p.addView(dailyQuestionCard()); p.addView(space(16));
        Button quiz = primaryBtn("Poora Revision Quiz Khelo  →");
        quiz.setOnClickListener(v -> navigate("Quiz", true));
        p.addView(quiz, new LinearLayout.LayoutParams(-1, dp(52))); p.addView(space(10));
        Button notes = secondaryBtn("Beginner Notes Padho"); notes.setGravity(Gravity.CENTER);
        notes.setOnClickListener(v -> navigate("Notes", true));
        p.addView(notes, new LinearLayout.LayoutParams(-1, dp(50)));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- PAPER TRADING (virtual, manual price — koi live data daawa nahi) ----------
    private JSONArray paperTrades() {
        try { return new JSONArray(prefs().getString("paper_trades", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }
    private void savePaperTrades(JSONArray arr) {
        prefs().edit().putString("paper_trades", arr.toString()).apply();
    }
    private double parseNum(String s, double def) {
        try { return Double.parseDouble(s.trim().replace(",", "")); } catch (Exception e) { return def; }
    }
    private String money(double v) {
        long r = Math.round(v);
        return (r < 0 ? "-₹" : "₹") + inr((int) Math.min(Integer.MAX_VALUE, Math.abs(r)));
    }
    private void showPaperTradingScreen() {
        shell("Courses"); tab = "PaperTrading";
        LinearLayout p = page();
        p.addView(eyebrow("📈 PAPER TRADING")); p.addView(bold("Bina Paisa Practice", 28, TEXT));
        p.addView(txt("Virtual ₹1,00,000 se practice karo. Price tum khud likhte ho (app me live price nahi aata) — ye sirf seekhne ke liye hai, asli paisa nahi lagta.", 14, MUTED));
        p.addView(space(16));
        JSONArray trades = paperTrades();
        double invested = 0, current = 0;
        for (int i = 0; i < trades.length(); i++) {
            JSONObject t = trades.optJSONObject(i); if (t == null) continue;
            invested += t.optDouble("q", 0) * t.optDouble("b", 0);
            current += t.optDouble("q", 0) * t.optDouble("c", t.optDouble("b", 0));
        }
        double pnl = current - invested;
        LinearLayout sum = gradientCard();
        sum.addView(chip("VIRTUAL PORTFOLIO", Color.BLACK, GOLD)); sum.addView(space(10));
        LinearLayout srow = hRow();
        String[][] ss = {{"₹1,00,000", "Virtual paisa"},
                {money(invested), "Lagaya hua"},
                {(pnl >= 0 ? "+" : "") + money(pnl), "Paper P&L"}};
        for (int i = 0; i < ss.length; i++) {
            LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER); box.setPadding(dp(4), dp(10), dp(4), dp(10));
            box.setBackground(glassBg(14, Color.argb(40, 255, 255, 255), Color.argb(70, 255, 255, 255)));
            TextView v = bold(ss[i][0], 15, i == 2 ? (pnl >= 0 ? Color.rgb(110,231,183) : Color.rgb(252,165,165)) : Color.WHITE);
            v.setGravity(Gravity.CENTER);
            TextView l = txt(ss[i][1], 10, Color.rgb(203,213,235)); l.setGravity(Gravity.CENTER);
            box.addView(v); box.addView(l);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.setMargins(dp(8), 0, 0, 0);
            srow.addView(box, lp);
        }
        sum.addView(srow); p.addView(sum); p.addView(space(16));
        // Add trade form
        LinearLayout form = card();
        form.addView(bold("Nayi Paper Trade Jodo", 17, TEXT)); form.addView(space(12));
        form.addView(fieldLabel("Share / Index ka naam"));
        EditText sym = input("Jaise RELIANCE ya NIFTY");
        sym.setText(paperPrefill);
        form.addView(sym, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        LinearLayout qr = hRow();
        LinearLayout qBox = new LinearLayout(this); qBox.setOrientation(LinearLayout.VERTICAL);
        qBox.addView(fieldLabel("Quantity"));
        EditText qty = input("Jaise 10");
        qty.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        qBox.addView(qty, new LinearLayout.LayoutParams(-1, dp(54)));
        qr.addView(qBox, halfLp(false));
        LinearLayout bBox = new LinearLayout(this); bBox.setOrientation(LinearLayout.VERTICAL);
        bBox.addView(fieldLabel("Buy price ₹"));
        EditText buy = input("Jaise 2500");
        buy.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        bBox.addView(buy, new LinearLayout.LayoutParams(-1, dp(54)));
        qr.addView(bBox, halfLp(true));
        form.addView(qr); form.addView(space(14));
        Button add = primaryBtn("Paper Trade Jodo  →");
        add.setOnClickListener(v -> {
            String sName = sym.getText().toString().trim().toUpperCase(Locale.ENGLISH);
            double q = parseNum(qty.getText().toString(), 0);
            double b = parseNum(buy.getText().toString(), 0);
            if (sName.isEmpty()) { toast("Share ka naam likho"); return; }
            if (q <= 0 || b <= 0) { toast("Quantity aur buy price sahi likho"); return; }
            if (q * b > 100000) { toast("Virtual ₹1,00,000 se zyada ki trade nahi"); return; }
            try {
                JSONArray arr = paperTrades();
                arr.put(new JSONObject().put("s", sName).put("q", q).put("b", b).put("c", b));
                savePaperTrades(arr); paperPrefill = "";
                toast("Paper trade jud gayi ✓"); showPaperTradingScreen();
            } catch (Exception e) { message("Trade nahi judi", e.getMessage()); }
        });
        form.addView(add, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(form); p.addView(space(16));
        p.addView(sectionHead("Meri Paper Trades", null, null)); p.addView(space(10));
        if (trades.length() == 0) {
            LinearLayout empty = card();
            empty.addView(txt("Abhi koi paper trade nahi hai. Upar se pehli trade jodo aur roz current price update karke dekho seekh kya milti hai.", 14, MUTED));
            p.addView(empty); p.addView(space(12));
        }
        for (int i = 0; i < trades.length(); i++) {
            final int idx = i;
            JSONObject t = trades.optJSONObject(i); if (t == null) continue;
            double q = t.optDouble("q", 0), b = t.optDouble("b", 0), cur = t.optDouble("c", b);
            double tpnl = q * (cur - b);
            double pct = b > 0 ? (cur - b) * 100.0 / b : 0;
            LinearLayout c = card();
            LinearLayout head = hRow(); head.setGravity(Gravity.CENTER_VERTICAL);
            head.addView(bold(t.optString("s", "?"), 18, TEXT), new LinearLayout.LayoutParams(0, -2, 1));
            TextView pv = bold((tpnl >= 0 ? "+" : "") + money(tpnl) + "  (" + String.format(Locale.ENGLISH, "%.1f", pct) + "%)",
                    14, tpnl >= 0 ? GREEN : RED);
            head.addView(pv);
            c.addView(head); c.addView(space(4));
            c.addView(txt("Qty " + (q == Math.floor(q) ? String.valueOf((long) q) : String.valueOf(q))
                    + "  •  Buy " + money(b) + "  •  Abhi " + money(cur), 13, MUTED));
            c.addView(space(12));
            LinearLayout ur = hRow();
            EditText curIn = input("Aaj ka price ₹");
            curIn.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
            ur.addView(curIn, new LinearLayout.LayoutParams(0, dp(50), 1));
            Button upd = secondaryBtn("Price Update"); upd.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams ulp = new LinearLayout.LayoutParams(dp(140), dp(50));
            ulp.setMargins(dp(10), 0, 0, 0);
            upd.setOnClickListener(v -> {
                double np = parseNum(curIn.getText().toString(), 0);
                if (np <= 0) { toast("Sahi price likho"); return; }
                try {
                    JSONArray arr = paperTrades();
                    JSONObject o = arr.optJSONObject(idx);
                    if (o != null) { o.put("c", np); savePaperTrades(arr); showPaperTradingScreen(); }
                } catch (Exception e) { message("Update nahi hua", e.getMessage()); }
            });
            ur.addView(upd, ulp);
            c.addView(ur); c.addView(space(10));
            Button sell = dangerBtn("Trade Band Karo (Sell / Delete)");
            sell.setOnClickListener(v -> {
                JSONArray arr = paperTrades();
                JSONArray next = new JSONArray();
                for (int j = 0; j < arr.length(); j++) if (j != idx) next.put(arr.optJSONObject(j));
                savePaperTrades(next); toast("Trade band ho gayi"); showPaperTradingScreen();
            });
            c.addView(sell, new LinearLayout.LayoutParams(-1, dp(48)));
            p.addView(c); p.addView(space(12));
        }
        if (trades.length() > 0) {
            Button reset = secondaryBtn("Sab Paper Trades Reset Karo"); reset.setGravity(Gravity.CENTER);
            reset.setOnClickListener(v -> new AlertDialog.Builder(this)
                    .setTitle("Reset karein?")
                    .setMessage("Saari paper trades hat jayengi aur virtual ₹1,00,000 se phir shuru hoga.")
                    .setPositiveButton("Reset Karo", (d, w) -> { savePaperTrades(new JSONArray()); showPaperTradingScreen(); })
                    .setNegativeButton("Nahi", null).show());
            p.addView(reset, new LinearLayout.LayoutParams(-1, dp(50))); p.addView(space(12));
        }
        p.addView(txt("Paper trading seekhne ke liye hai. Asli market me paisa lagane se pehle poori samajh aur risk plan zaroor rakho.", 12, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- WATCHLIST ----------
    private JSONArray watchlistItems() {
        try { return new JSONArray(prefs().getString("watchlist", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }
    private void showWatchlistScreen() {
        shell("Courses"); tab = "Watchlist";
        LinearLayout p = page();
        p.addView(eyebrow("★ WATCHLIST")); p.addView(bold("Meri Watchlist", 28, TEXT));
        p.addView(txt("Jo share seekhne ke liye dekhna chahte ho, yaha jodo. Ye koi tip ya recommendation nahi hai — sirf tumhari apni list hai.", 14, MUTED));
        p.addView(space(16));
        LinearLayout form = card();
        form.addView(fieldLabel("Share / Index ka naam"));
        EditText sym = input("Jaise NIFTY, BANKNIFTY, RELIANCE");
        form.addView(sym, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        form.addView(fieldLabel("Note (kyun dekh rahe ho?)"));
        EditText note = input("Jaise support level seekhna hai");
        form.addView(note, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(14));
        Button add = primaryBtn("Watchlist Me Jodo  →");
        add.setOnClickListener(v -> {
            String sName = sym.getText().toString().trim().toUpperCase(Locale.ENGLISH);
            if (sName.isEmpty()) { toast("Share ka naam likho"); return; }
            JSONArray arr = watchlistItems();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null && sName.equalsIgnoreCase(o.optString("s", ""))) { toast("Ye pehle se watchlist me hai"); return; }
            }
            try {
                arr.put(new JSONObject().put("s", sName).put("n", note.getText().toString().trim()));
                prefs().edit().putString("watchlist", arr.toString()).apply();
                toast("Watchlist me jud gaya ★"); showWatchlistScreen();
            } catch (Exception e) { message("Nahi juda", e.getMessage()); }
        });
        form.addView(add, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(form); p.addView(space(16));
        JSONArray items = watchlistItems();
        p.addView(sectionHead("Mere Shares (" + items.length() + ")", null, null)); p.addView(space(10));
        if (items.length() == 0) {
            LinearLayout empty = card();
            empty.addView(txt("Watchlist khaali hai. Upar se pehla share jodo — jaise NIFTY se shuru karo aur chart dekhna seekho.", 14, MUTED));
            p.addView(empty);
        }
        for (int i = 0; i < items.length(); i++) {
            final int idx = i;
            JSONObject o = items.optJSONObject(i); if (o == null) continue;
            String sName = o.optString("s", "?"), n = o.optString("n", "");
            LinearLayout c = card();
            LinearLayout head = hRow(); head.setGravity(Gravity.CENTER_VERTICAL);
            TextView star = txt("★", 20, GOLD); star.setGravity(Gravity.CENTER);
            star.setBackground(round(CARD_2, 14));
            head.addView(star, new LinearLayout.LayoutParams(dp(44), dp(44)));
            LinearLayout texts = new LinearLayout(this); texts.setOrientation(LinearLayout.VERTICAL);
            texts.setPadding(dp(14), 0, 0, 0);
            texts.addView(bold(sName, 17, TEXT));
            if (!n.isEmpty()) texts.addView(txt(n, 12.5f, MUTED));
            head.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
            c.addView(head); c.addView(space(12));
            LinearLayout br = hRow();
            Button paper = primaryBtn("Paper Trade");
            paper.setOnClickListener(v -> { paperPrefill = sName; navigate("PaperTrading", true); });
            br.addView(paper, halfLp(false));
            Button del = secondaryBtn("Hatao"); del.setGravity(Gravity.CENTER);
            del.setTextColor(RED);
            del.setOnClickListener(v -> {
                JSONArray arr = watchlistItems(); JSONArray next = new JSONArray();
                for (int j = 0; j < arr.length(); j++) if (j != idx) next.put(arr.optJSONObject(j));
                prefs().edit().putString("watchlist", next.toString()).apply();
                toast("Watchlist se hat gaya"); showWatchlistScreen();
            });
            br.addView(del, halfLp(true));
            c.addView(br);
            p.addView(c); p.addView(space(12));
        }
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- WELCOME ONBOARDING (naye user ke liye) ----------
    private boolean onboardingDone() { return prefs().getBoolean("onboarding_done", false); }
    private void markOnboardingDone() { prefs().edit().putBoolean("onboarding_done", true).apply(); }
    private View welcomeCard() {
        LinearLayout c = card();
        c.setBackground(glassBg(24, darkMode ? Color.rgb(42,32,8) : Color.rgb(255,247,224), GOLD));
        c.addView(chip("👋 NAYE HO? YAHAN SE SHURU KARO", Color.BLACK, GOLD)); c.addView(space(10));
        c.addView(bold("Stock Scorcher me swagat hai, " + firstName() + "!", 19, TEXT)); c.addView(space(4));
        c.addView(txt("Pehla kadam: Day 1-3 free classes. Phir roz ka sawal, notes aur paper practice — bina asli paisa lagaye.", 13.5f, MUTED));
        c.addView(space(12));
        LinearLayout row = hRow();
        Button guide = primaryBtn("Guide Dekho  →");
        guide.setOnClickListener(v -> navigate("Welcome", true));
        row.addView(guide, halfLp(false));
        Button skip = secondaryBtn("Samajh Gaya ✓"); skip.setGravity(Gravity.CENTER);
        skip.setOnClickListener(v -> { markOnboardingDone(); showHome(); });
        row.addView(skip, halfLp(true));
        c.addView(row);
        LinearLayout wrap = new LinearLayout(this); wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.addView(c); wrap.addView(space(16));
        return wrap;
    }
    private void showWelcomeScreen() {
        shell("Home"); tab = "Welcome";
        LinearLayout p = page();
        LinearLayout hero = gradientCard();
        hero.addView(chip("👋 WELCOME • STOCK SCORCHER", Color.BLACK, GOLD)); hero.addView(space(12));
        hero.addView(bold("Namaste, " + firstName() + "!\nSeekhna yahan se shuru karo", 27, Color.WHITE)); hero.addView(space(8));
        hero.addView(txt("Ye app stock market education ke liye hai — koi tip nahi, koi return ka vaada nahi. Neeche 4 kadam follow karo, bas.", 13.5f, Color.rgb(215,219,232)));
        p.addView(hero); p.addView(space(18));
        String[][] steps = {
            {"1", "Day 1-3 Free Classes", "Pehle free me basics samjho. Free tab me request bhejo, approval ke baad video app me hi chalegi.", "Free Classes Kholo"},
            {"2", "Roz Seekho", "Aaj ka Sawal, Beginner Notes aur Revision Quiz — roz 10 minute kaafi hai. Streak banao 🔥", "Aaj ka Sawal"},
            {"3", "Bina Paisa Practice", "Paper Trading + Trading Journal me practice karo. Galtiyan journal me likho, wahi asli seekh hai.", "Paper Trading"},
            {"4", "Jab Ready Ho, Course", "Free classes ke baad hi course ka faisla lo. Koi jaldi nahi, koi pressure nahi.", "Courses Dekho"}};
        Runnable[] acts = {
            () -> { markOnboardingDone(); showTab("Free"); },
            () -> { markOnboardingDone(); navigate("DailyQuestion", true); },
            () -> { markOnboardingDone(); navigate("PaperTrading", true); },
            () -> { markOnboardingDone(); showTab("Courses"); }};
        for (int i = 0; i < steps.length; i++) {
            final int idx = i;
            LinearLayout c = card();
            LinearLayout row = hRow();
            TextView num = bold(steps[i][0], 20, Color.BLACK); num.setGravity(Gravity.CENTER);
            num.setBackground(ringOval()); num.setElevation(dp(8));
            row.addView(num, new LinearLayout.LayoutParams(dp(48), dp(48)));
            LinearLayout texts = new LinearLayout(this); texts.setOrientation(LinearLayout.VERTICAL);
            texts.setPadding(dp(14), 0, 0, 0);
            texts.addView(bold(steps[i][1], 17, TEXT)); texts.addView(space(3));
            texts.addView(txt(steps[i][2], 13, MUTED));
            row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
            c.addView(row); c.addView(space(12));
            Button b = primaryBtn(steps[i][3] + "  →");
            b.setOnClickListener(v -> acts[idx].run());
            c.addView(b, new LinearLayout.LayoutParams(-1, dp(50)));
            p.addView(c); p.addView(space(12));
        }
        LinearLayout rules = card();
        rules.addView(bold("3 Niyam Yaad Rakho", 17, TEXT)); rules.addView(space(8));
        rules.addView(txt("1. Pehle seekho, paisa baad me.\n2. Stop loss aur risk plan bina trade nahi.\n3. Koi tip / guaranteed return bole to samjho jhooth hai.", 13.5f, MUTED));
        p.addView(rules); p.addView(space(16));
        Button home = secondaryBtn("Home Dekho"); home.setGravity(Gravity.CENTER);
        home.setOnClickListener(v -> { markOnboardingDone(); navigate("Home", false); });
        p.addView(home, new LinearLayout.LayoutParams(-1, dp(52)));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- TRADING JOURNAL (phone me save, export bhi) ----------
    private JSONArray journalEntries() {
        try { return new JSONArray(prefs().getString("journal_entries", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }
    private void saveJournal(JSONArray arr) { prefs().edit().putString("journal_entries", arr.toString()).apply(); }
    private String journalReport() {
        JSONArray arr = journalEntries();
        StringBuilder sb = new StringBuilder();
        sb.append("Stock Scorcher — Trading Journal Report\n");
        sb.append("Naam: ").append(displayName()).append("\n");
        sb.append("Tarikh: ").append(new SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(new java.util.Date())).append("\n");
        sb.append("Kul entries: ").append(arr.length()).append("\n\n");
        double net = 0; int wins = 0, losses = 0;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i); if (o == null) continue;
            double q = o.optDouble("q", 0), en = o.optDouble("en", 0), ex = o.optDouble("ex", 0);
            boolean sell = "Sell".equals(o.optString("side", "Buy"));
            sb.append(i + 1).append(". ").append(o.optString("d", "")).append("  ")
              .append(o.optString("s", "?")).append("  ").append(o.optString("side", "Buy"))
              .append("  Qty ").append(q == Math.floor(q) ? String.valueOf((long) q) : String.valueOf(q))
              .append("  Entry ").append(money(en));
            if (ex > 0) {
                double pnl = q * (sell ? (en - ex) : (ex - en)); net += pnl;
                if (pnl > 0) wins++; else if (pnl < 0) losses++;
                sb.append("  Exit ").append(money(ex)).append("  P&L ").append((pnl >= 0 ? "+" : "") + money(pnl));
            } else sb.append("  (abhi open / exit nahi)");
            sb.append("\n   Wajah: ").append(o.optString("why", "-"));
            if (!o.optString("lesson", "").isEmpty()) sb.append("\n   Seekh/Galti: ").append(o.optString("lesson", ""));
            if (!o.optString("emo", "").isEmpty()) sb.append("\n   Emotion: ").append(o.optString("emo", ""));
            sb.append("\n");
        }
        sb.append("\nBand trades: jeet ").append(wins).append(", haar ").append(losses)
          .append(", net P&L ").append((net >= 0 ? "+" : "") + money(net)).append("\n");
        sb.append("\nEducational record only, not financial advice. Stock Scorcher — Learn | Analyze | Grow");
        return sb.toString();
    }
    private void exportJournal() {
        String report = journalReport();
        if (Build.VERSION.SDK_INT >= 29) {
            try {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, "stock-scorcher-journal.txt");
                cv.put(MediaStore.Downloads.MIME_TYPE, "text/plain");
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri != null) {
                    try (java.io.OutputStream os = getContentResolver().openOutputStream(uri)) {
                        os.write(report.getBytes("UTF-8"));
                    }
                    toast("Journal report Downloads me save ho gaya ✓");
                    return;
                }
            } catch (Exception ignored) { }
        }
        shareText(report);
    }
    private void showJournalScreen() {
        shell("Free"); tab = "Journal";
        LinearLayout p = page();
        p.addView(eyebrow("📓 TRADING JOURNAL")); p.addView(bold("Meri Trade Diary", 28, TEXT));
        p.addView(txt("Har trade ki wajah, result aur seekh likho. Journal hi sabse bada teacher hai — ye sirf tumhare phone me save hota hai.", 14, MUTED));
        p.addView(space(16));
        JSONArray arr = journalEntries();
        int wins = 0, losses = 0, closed = 0; double net = 0;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i); if (o == null) continue;
            double q = o.optDouble("q", 0), en = o.optDouble("en", 0), ex = o.optDouble("ex", 0);
            if (ex > 0) {
                closed++;
                double pnl = q * ("Sell".equals(o.optString("side", "Buy")) ? (en - ex) : (ex - en));
                net += pnl; if (pnl > 0) wins++; else if (pnl < 0) losses++;
            }
        }
        LinearLayout sum = gradientCard();
        sum.addView(chip("JOURNAL SUMMARY", Color.BLACK, GOLD)); sum.addView(space(10));
        LinearLayout srow = hRow();
        String[][] ss = {{String.valueOf(arr.length()), "Kul entries"},
                {wins + " / " + losses, "Jeet / Haar"},
                {(net >= 0 ? "+" : "") + money(net), "Net P&L (band)"}};
        for (int i = 0; i < ss.length; i++) {
            LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER); box.setPadding(dp(4), dp(10), dp(4), dp(10));
            box.setBackground(glassBg(14, Color.argb(40,255,255,255), Color.argb(70,255,255,255)));
            TextView v = bold(ss[i][0], 15, i == 2 ? (net >= 0 ? Color.rgb(110,231,183) : Color.rgb(252,165,165)) : Color.WHITE);
            v.setGravity(Gravity.CENTER);
            TextView l = txt(ss[i][1], 10, Color.rgb(203,213,235)); l.setGravity(Gravity.CENTER);
            box.addView(v); box.addView(l);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.setMargins(dp(8), 0, 0, 0);
            srow.addView(box, lp);
        }
        sum.addView(srow); p.addView(sum); p.addView(space(12));
        LinearLayout erow = hRow();
        Button exp = primaryBtn("⬇ Report Export");
        exp.setOnClickListener(v -> { if (journalEntries().length() == 0) toast("Pehle ek entry jodo"); else exportJournal(); });
        erow.addView(exp, halfLp(false));
        Button shr = secondaryBtn("Report Share Karo"); shr.setGravity(Gravity.CENTER);
        shr.setOnClickListener(v -> { if (journalEntries().length() == 0) toast("Pehle ek entry jodo"); else shareText(journalReport()); });
        erow.addView(shr, halfLp(true));
        p.addView(erow); p.addView(space(16));
        // Add entry form
        LinearLayout form = card();
        form.addView(bold("Nayi Entry Jodo", 17, TEXT)); form.addView(space(12));
        form.addView(fieldLabel("Share / Index ka naam"));
        EditText sym = input("Jaise NIFTY ya RELIANCE");
        form.addView(sym, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        form.addView(fieldLabel("Buy ya Sell? (Buy / Sell likho)"));
        EditText side = input("Buy"); side.setText("Buy");
        form.addView(side, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        LinearLayout qr = hRow();
        LinearLayout qBox = new LinearLayout(this); qBox.setOrientation(LinearLayout.VERTICAL);
        qBox.addView(fieldLabel("Quantity"));
        EditText qty = input("Jaise 10"); qty.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        qBox.addView(qty, new LinearLayout.LayoutParams(-1, dp(54))); qr.addView(qBox, halfLp(false));
        LinearLayout eBox = new LinearLayout(this); eBox.setOrientation(LinearLayout.VERTICAL);
        eBox.addView(fieldLabel("Entry price ₹"));
        EditText entry = input("Jaise 2500"); entry.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        eBox.addView(entry, new LinearLayout.LayoutParams(-1, dp(54))); qr.addView(eBox, halfLp(true));
        form.addView(qr); form.addView(space(12));
        form.addView(fieldLabel("Exit price ₹ (band ho gayi ho to, warna khaali)"));
        EditText exit = input("Jaise 2620"); exit.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        form.addView(exit, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        form.addView(fieldLabel("Wajah — kyun liya? (plan kya tha)"));
        EditText why = input("Jaise support par bounce ka plan, stop loss tay tha");
        form.addView(why, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        form.addView(fieldLabel("Seekh / Galti"));
        EditText lesson = input("Jaise jaldi exit kar diya, plan follow karna hai");
        form.addView(lesson, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(12));
        form.addView(fieldLabel("Emotion (shaant / lalach / dar / FOMO)"));
        EditText emo = input("Jaise shaant");
        form.addView(emo, new LinearLayout.LayoutParams(-1, dp(54))); form.addView(space(14));
        Button add = primaryBtn("Journal Me Jodo  →");
        add.setOnClickListener(v -> {
            String sName = sym.getText().toString().trim().toUpperCase(Locale.ENGLISH);
            double q = parseNum(qty.getText().toString(), 0);
            double en = parseNum(entry.getText().toString(), 0);
            double ex = parseNum(exit.getText().toString(), 0);
            if (sName.isEmpty()) { toast("Share ka naam likho"); return; }
            if (q <= 0 || en <= 0) { toast("Quantity aur entry price sahi likho"); return; }
            if (why.getText().toString().trim().isEmpty()) { toast("Wajah zaroor likho — wahi asli seekh hai"); return; }
            try {
                JSONArray a = journalEntries();
                JSONObject o = new JSONObject();
                o.put("d", new SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(new java.util.Date()));
                o.put("s", sName);
                o.put("side", side.getText().toString().trim().equalsIgnoreCase("sell") ? "Sell" : "Buy");
                o.put("q", q); o.put("en", en); o.put("ex", ex);
                o.put("why", why.getText().toString().trim());
                o.put("lesson", lesson.getText().toString().trim());
                o.put("emo", emo.getText().toString().trim());
                JSONArray next = new JSONArray(); next.put(o);
                for (int i = 0; i < a.length(); i++) next.put(a.optJSONObject(i));
                saveJournal(next);
                toast("Journal entry jud gayi ✓"); showJournalScreen();
            } catch (Exception e) { message("Entry nahi judi", e.getMessage()); }
        });
        form.addView(add, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(form); p.addView(space(16));
        p.addView(sectionHead("Meri Entries (" + arr.length() + ")", null, null)); p.addView(space(10));
        if (arr.length() == 0) {
            LinearLayout empty = card();
            empty.addView(txt("Abhi koi entry nahi hai. Paper trade ho ya asli — wajah likhkar pehli entry jodo.", 14, MUTED));
            p.addView(empty); p.addView(space(12));
        }
        for (int i = 0; i < arr.length(); i++) {
            final int idx = i;
            JSONObject o = arr.optJSONObject(i); if (o == null) continue;
            double q = o.optDouble("q", 0), en = o.optDouble("en", 0), ex = o.optDouble("ex", 0);
            boolean sell = "Sell".equals(o.optString("side", "Buy"));
            LinearLayout c = card();
            LinearLayout head = hRow(); head.setGravity(Gravity.CENTER_VERTICAL);
            head.addView(bold(o.optString("s", "?") + "  •  " + o.optString("side", "Buy"), 17, TEXT),
                    new LinearLayout.LayoutParams(0, -2, 1));
            if (ex > 0) {
                double pnl = q * (sell ? (en - ex) : (ex - en));
                head.addView(bold((pnl >= 0 ? "+" : "") + money(pnl), 14, pnl >= 0 ? GREEN : RED));
            } else head.addView(chip("OPEN", Color.BLACK, GOLD));
            c.addView(head); c.addView(space(4));
            c.addView(txt(o.optString("d", "") + "  •  Qty " + (q == Math.floor(q) ? String.valueOf((long) q) : String.valueOf(q))
                    + "  •  Entry " + money(en) + (ex > 0 ? "  •  Exit " + money(ex) : ""), 13, MUTED));
            c.addView(space(8));
            c.addView(txt("Wajah: " + o.optString("why", "-"), 13.5f, TEXT));
            if (!o.optString("lesson", "").isEmpty()) { c.addView(space(4)); c.addView(txt("Seekh: " + o.optString("lesson", ""), 13.5f, MUTED)); }
            if (!o.optString("emo", "").isEmpty()) { c.addView(space(4)); c.addView(txt("Emotion: " + o.optString("emo", ""), 13, MUTED)); }
            c.addView(space(12));
            Button del = dangerBtn("Entry Hatao");
            del.setOnClickListener(v -> new AlertDialog.Builder(this)
                    .setTitle("Entry hatayein?")
                    .setMessage("Ye journal entry hat jayegi.")
                    .setPositiveButton("Hatao", (d, w) -> {
                        JSONArray a = journalEntries(); JSONArray next = new JSONArray();
                        for (int j = 0; j < a.length(); j++) if (j != idx) next.put(a.optJSONObject(j));
                        saveJournal(next); toast("Entry hat gayi"); showJournalScreen();
                    })
                    .setNegativeButton("Nahi", null).show());
            c.addView(del, new LinearLayout.LayoutParams(-1, dp(48)));
            p.addView(c); p.addView(space(12));
        }
        p.addView(txt("Journal seekhne ke liye hai. P&L yahan tumhare likhe price par hai — brokerage/charges isme nahi jude.", 12, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- MARKET HOLIDAY CALENDAR 2027 (NSE circular 22 Dec 2026) ----------
    private static final String[][] HOLIDAYS_2027 = {
        {"2027-01-26", "26 Jan 2027", "Tuesday", "Republic Day"},
        {"2027-03-10", "10 Mar 2027", "Wednesday", "Id-Ul-Fitr (Ramadan Eid)"},
        {"2027-03-22", "22 Mar 2027", "Monday", "Holi"},
        {"2027-03-26", "26 Mar 2027", "Friday", "Good Friday"},
        {"2027-04-14", "14 Apr 2027", "Wednesday", "Dr. Baba Saheb Ambedkar Jayanti"},
        {"2027-04-15", "15 Apr 2027", "Thursday", "Shri Ram Navami"},
        {"2027-04-19", "19 Apr 2027", "Monday", "Shri Mahavir Jayanti"},
        {"2027-05-17", "17 May 2027", "Monday", "Bakri Id"},
        {"2027-06-16", "16 Jun 2027", "Wednesday", "Muharram"},
        {"2027-10-29", "29 Oct 2027", "Friday", "Diwali Laxmi Pujan (Muhurat Trading hogi)"}};
    private static final String[][] HOLIDAYS_WEEKEND_2027 = {
        {"6 Mar 2027", "Saturday", "Mahashivratri"},
        {"1 May 2027", "Saturday", "Maharashtra Day"},
        {"15 Aug 2027", "Sunday", "Independence Day"},
        {"4 Sep 2027", "Saturday", "Ganesh Chaturthi"},
        {"2 Oct 2027", "Saturday", "Mahatma Gandhi Jayanti"},
        {"9 Oct 2027", "Saturday", "Dussehra"},
        {"30 Oct 2027", "Saturday", "Diwali — Balipratipada"},
        {"14 Nov 2027", "Sunday", "Prakash Gurpurb Sri Guru Nanak Dev"},
        {"25 Dec 2027", "Saturday", "Christmas"}};
    private void showHolidaysScreen() {
        shell("Free"); tab = "Holidays";
        LinearLayout p = page();
        p.addView(eyebrow("🗓 MARKET CALENDAR")); p.addView(bold("Market Holidays 2027", 28, TEXT));
        p.addView(txt("NSE/BSE aam taur par Monday–Friday, subah 9:15 se dopahar 3:30 baje tak khulta hai. Neeche 2027 ki chhuttiyan hain.", 14, MUTED));
        p.addView(space(16));
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.ENGLISH).format(new java.util.Date());
        String[] next = null;
        for (String[] h : HOLIDAYS_2027) if (h[0].compareTo(today) >= 0) { next = h; break; }
        LinearLayout hero = gradientCard();
        hero.addView(chip("AGLI CHHUTTI", Color.BLACK, GOLD)); hero.addView(space(10));
        if (next != null) {
            hero.addView(bold(next[1] + " — " + next[3], 20, Color.WHITE)); hero.addView(space(4));
            hero.addView(txt(next[2] + " ko market band rahega. Us din seekhne/practice ka din rakho.", 13, Color.rgb(203,213,235)));
        } else {
            hero.addView(bold("2027 ki chhuttiyan khatm", 20, Color.WHITE)); hero.addView(space(4));
            hero.addView(txt("Naye saal ki list NSE circular se aayegi.", 13, Color.rgb(203,213,235)));
        }
        p.addView(hero); p.addView(space(18));
        p.addView(sectionHead("Weekday Chhuttiyan (Market Band)", null, null)); p.addView(space(10));
        for (String[] h : HOLIDAYS_2027) {
            boolean past = h[0].compareTo(today) < 0;
            LinearLayout c = card(); c.setPadding(dp(16), dp(14), dp(16), dp(14));
            LinearLayout row = hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout texts = new LinearLayout(this); texts.setOrientation(LinearLayout.VERTICAL);
            texts.addView(bold(h[3], 15.5f, past ? MUTED : TEXT));
            texts.addView(txt(h[1] + "  •  " + h[2], 12.5f, MUTED));
            row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
            row.addView(chip(past ? "HO GAYI" : "BAND", Color.BLACK, past ? Color.rgb(203,213,225) : GOLD));
            c.addView(row);
            p.addView(c); p.addView(space(10));
        }
        p.addView(space(8));
        p.addView(sectionHead("Weekend Par Padne Wali Chhuttiyan", null, null)); p.addView(space(10));
        LinearLayout wc = card();
        for (int i = 0; i < HOLIDAYS_WEEKEND_2027.length; i++) {
            String[] h = HOLIDAYS_WEEKEND_2027[i];
            TextView s = txt(h[0] + " (" + h[1] + ") — " + h[2], 13.5f, TEXT);
            s.setPadding(0, dp(6), 0, dp(6));
            wc.addView(s);
            if (i < HOLIDAYS_WEEKEND_2027.length - 1) wc.addView(divider());
        }
        p.addView(wc); p.addView(space(16));
        p.addView(txt("Source: NSE circular (22 Dec 2026) ke hisaab se. Exchange kabhi-kabhi date badal sakta hai — bade faisle se pehle NSE/BSE website par confirm kar lo. Muhurat Trading 29 Oct 2027 ko hogi, time baad me announce hoga.", 12, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- EDUCATION TOPICS (IPO / MF-ETF / Options / Indicators / Fundamentals) ----------
    private void eduSection(LinearLayout p, String title, String body) {
        LinearLayout c = card();
        c.addView(bold(title, 17, TEXT)); c.addView(space(6));
        c.addView(txt(body, 14, MUTED));
        p.addView(c); p.addView(space(12));
    }
    private void showEduScreen(String key) {
        shell("Free"); tab = key;
        LinearLayout p = page();
        String eb, title, intro;
        String[][] secs;
        if ("IpoLearn".equals(key)) {
            eb = "🏢 IPO BASICS"; title = "IPO Seekho";
            intro = "IPO matlab company pehli baar public ko share bechti hai. Ye sirf samajhne ke liye hai — kisi IPO me paisa lagane ki salah nahi hai.";
            secs = new String[][]{
                {"IPO kya hota hai?", "Jab koi private company pehli baar apne shares aam public ko bechti hai, use Initial Public Offering (IPO) kehte hain. Uske baad share stock exchange par kharida-becha ja sakta hai."},
                {"Apply kaise hota hai?", "Demat account chahiye. Broker app se lot me apply hota hai, price band me price chunte hain, aur UPI se paisa block (mandate) hota hai. Allotment na mile to paisa wapas unblock ho jata hai."},
                {"Lot, Price Band, Allotment", "Lot matlab shares ka ek packet — usse kam apply nahi hota. Price band matlab kam-se-kam aur zyada-se-zyada price ki range. Zyada apply aaye to allotment lottery jaise banta hai, sabko nahi milta."},
                {"Listing ke din kya hota hai?", "Share exchange par pehli baar trade hota hai. Price IPO price se upar bhi ja sakta hai, neeche bhi — koi guarantee nahi hoti."},
                {"Risk aur galatfehmi", "Har IPO munafa nahi deta. 'GMP' (grey market premium) unofficial hota hai, uspar bharosa mat karo. Company kya karti hai, paisa kyun chahiye, karz kitna hai — ye padhna seekho."},
                {"Seekhne ki checklist", "1. Company ka kaam samjho\n2. Price band aur lot size dekho\n3. Paisa block hone ka time samjho\n4. Listing par jaldbazi mat karo\n5. Pehle free classes se basics pakke karo"}};
        } else if ("MfLearn".equals(key)) {
            eb = "🧺 MUTUAL FUND / ETF"; title = "MF aur ETF Seekho";
            intro = "Mutual fund aur ETF lambe samay ki investment samajhne ke topics hain. Kisi scheme ki salah nahi hai — sirf education.";
            secs = new String[][]{
                {"Mutual Fund kya hai?", "Bahut se logo ka paisa ek jagah jama hokar shares/bonds me lagta hai, ek fund manager use chalata hai. Tumhe units milte hain, unki keemat NAV (Net Asset Value) kehlati hai."},
                {"SIP kya hai?", "Systematic Investment Plan — har mahine tay amount apne aap lagta hai. Isse aadat banti hai aur price upar-neeche ka asar average hota hai. Return ki guarantee SIP me bhi nahi hoti."},
                {"Expense Ratio aur Direct vs Regular", "Fund chalane ki fees expense ratio hai — jitni kam, utna paisa tumhare paas zyada bachta hai. Direct plan me beech wala commission nahi hota, isliye fees aam taur par kam hoti hai."},
                {"Index Fund kya hai?", "Jo fund Nifty/Sensex jaise index ko hi follow karta hai. Manager apni marzi se share nahi chunta, isliye fees kam hoti hai."},
                {"ETF, MF se alag kaise?", "ETF bhi fund hai, par share ki tarah exchange par din bhar kharida-becha ja sakta hai. Iske liye Demat account chahiye. MF din ke aakhir ki NAV par milta hai."},
                {"Risk aur checklist", "Market girne par MF/ETF ki value bhi girti hai. Pehle apna goal aur samay socho, fees dekho, aur kisi ke kehne par paisa mat lagao. Calculator section me SIP ka andaz dekh sakte ho — andaz, vaada nahi."}};
        } else if ("OptionsLearn".equals(key)) {
            eb = "⚠ OPTIONS BASICS"; title = "Options Seekho (Savdhani Se)";
            intro = "Options sabse zyada risk wala topic hai. Ye sirf samajhne ke liye hai — options trade karne ki salah bilkul nahi hai.";
            secs = new String[][]{
                {"Option kya hota hai?", "Option ek contract hai jo ek tay price (strike price) par, ek tay tarikh (expiry) tak share/index kharidne ya bechne ka haq deta hai. Is haq ke liye premium dena padta hai."},
                {"Call aur Put", "Call option: price upar jaane ki ummeed se liya jata hai. Put option: price neeche jaane ki ummeed se. Ummeed galat ho to premium poora ja sakta hai."},
                {"Buyer vs Seller ka risk", "Buyer ka zyada-se-zyada nuksaan premium tak hota hai, par premium aksar zero ho jata hai. Seller ka nuksaan bahut bada ho sakta hai. Isliye bina poori samajh ke options chhoona khatarnak hai."},
                {"Time Decay (Theta)", "Expiry paas aate hi option ki keemat samay ke saath ghisti hai, chahe price wahi rahe. Isi liye options me sirf disha sahi hona kaafi nahi, samay bhi sahi hona chahiye."},
                {"Greeks — sirf naam pehchano", "Delta, Theta, Vega jaise Greeks batate hain ki price, samay aur volatility badalne se option ki keemat kitni badlegi. Ye advanced topic hai, pehle basics pakke karo."},
                {"Hamari salah (education)", "Pehle Day 1-21 course, paper trading aur journal se neev banao. Options ko pehle sirf padho, paisa lagakar mat seekho. F&O me zyada tar log paisa khote hain — ye baat hamesha yaad rakho."}};
        } else if ("IndicatorsLearn".equals(key)) {
            eb = "📊 INDICATORS"; title = "Indicators Seekho";
            intro = "Indicator chart ko padhne me madad karta hai, bhavishya nahi batata. Koi indicator buy/sell ka signal guarantee nahi karta.";
            secs = new String[][]{
                {"Moving Average (SMA/EMA)", "Pichhle kuch din ke price ka average. Price average ke upar ho to trend upar ki taraf mana jata hai. EMA recent price ko zyada mahatva deta hai."},
                {"RSI", "0 se 100 ke beech ka number jo batata hai price kitni tezi se badha/gira. 70 ke upar 'overbought' aur 30 ke neeche 'oversold' kaha jata hai — par iska matlab turant ulta hoga, ye zaroori nahi."},
                {"MACD", "Do moving averages ke farak se trend aur momentum samajhne ka tool. Line cross hona ek ishara hai, pakka signal nahi."},
                {"VWAP", "Din bhar ka volume ke hisaab se average price. Intraday me price VWAP ke upar/neeche hai, isse din ki taakat samajhne me madad milti hai."},
                {"Bollinger Bands", "Average ke aas-paas bane band jo volatility dikhate hain. Band sikudna matlab shaanti, phailna matlab tez halchal."},
                {"Supertrend, ATR, Volume", "Supertrend trend ki disha dikhata hai. ATR batata hai price roz kitna hilta hai — stop loss tay karne me kaam aata hai. Volume batata hai kitne share bikey — bheed ka andaza."},
                {"Sahi istemal", "Ek saath 10 indicator mat lagao. 2-3 samjho, paper trading me test karo, journal me likho kya hua. Indicator ke peeche bhaagna bhi ek galti hai."}};
        } else {
            eb = "🏭 FUNDAMENTALS"; title = "Company Samajhna Seekho";
            intro = "Fundamental matlab company ka kaam, kamai aur karz samajhna. Kisi company me paisa lagane ki salah nahi hai — sirf padhna seekho.";
            secs = new String[][]{
                {"Company karti kya hai?", "Pehla sawal hamesha ye: company paisa kaise kamati hai? Jo kaam samajh na aaye, usme paisa lagana andhere me teer hai."},
                {"Revenue aur Profit", "Revenue matlab kul bikri, profit matlab kharche ke baad bacha paisa. Dono saal-dar-saal badh rahe hain ya ghat rahe hain — ye trend dekho."},
                {"P/E Ratio", "Price ko ek share ki kamai (EPS) se bhaag dene par P/E milta hai. Zyada P/E matlab log zyada ummeed laga rahe hain — mehenga hai ya sahi, ye akele P/E nahi batata."},
                {"ROE aur ROCE", "Company apne paisa par kitna kama rahi hai, iska andaza. Zyada aur sthir ROE/ROCE aam taur par achhi nishani mani jati hai."},
                {"Karz (Debt)", "Zyada karz wali company mushkil samay me phas sakti hai. Debt-to-equity ratio se andaza lagta hai ki karz hadd se zyada to nahi."},
                {"Promoter Holding", "Company ke malik/promoter ke paas kitne share hain. Promoter ke share girte jana ya girvi (pledge) hona savdhani ki baat hai."},
                {"Seekhne ki checklist", "1. Kaam samjho\n2. 3-5 saal ki kamai dekho\n3. Karz check karo\n4. Usi sector ki doosri company se tulna karo\n5. Samajh na aaye to paisa mat lagao"}};
        }
        p.addView(eyebrow(eb)); p.addView(bold(title, 28, TEXT));
        p.addView(txt(intro, 14, MUTED)); p.addView(space(16));
        for (String[] s : secs) eduSection(p, s[0], s[1]);
        LinearLayout row = hRow();
        Button free = primaryBtn("Free Classes  →");
        free.setOnClickListener(v -> showTab("Free"));
        row.addView(free, halfLp(false));
        Button gl = secondaryBtn("Glossary Dekho"); gl.setGravity(Gravity.CENTER);
        gl.setOnClickListener(v -> navigate("Glossary", true));
        row.addView(gl, halfLp(true));
        p.addView(row); p.addView(space(12));
        Button doubt = ghostBtn("Sawal hai? Doubt Poochho  →");
        doubt.setOnClickListener(v -> navigate("Doubt", true));
        p.addView(doubt, new LinearLayout.LayoutParams(-1, dp(48)));
        p.addView(space(8));
        p.addView(txt("Educational content only, not financial advice. No tips • No return promises", 11, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- COMMUNITY ----------
    private void showCommunityScreen() {
        shell("Home"); tab = "Community";
        LinearLayout p = page();
        p.addView(eyebrow("🤝 COMMUNITY")); p.addView(bold("Stock Scorcher Family", 28, TEXT));
        p.addView(txt("Roz ki seekh, free class ki khabar aur naye video — sab jagah ek hi naam: Stock Scorcher. Join karo aur seekhte raho.", 14, MUTED));
        p.addView(space(16));
        p.addView(menuRow("📸", "Instagram", "@stockscorcher2027 — roz reel", () -> openSocial("Instagram")));
        p.addView(menuRow("▶", "YouTube", "@stockscorcherofficial — Shorts + Sunday long video", () -> openSocial("YouTube")));
        p.addView(menuRow("✈", "Telegram Channel", "t.me/stockscorcher — roz update", () -> openSocial("Telegram")));
        p.addView(menuRow("💬", "WhatsApp Channel", "Stock Scorcher channel join karo", () -> openUrl("https://whatsapp.com/channel/0029Vb8FOUNE50UjbIQVFM3Q")));
        p.addView(menuRow("𝕏", "X (Twitter)", "@stockscorcher", () -> openUrl("https://x.com/stockscorcher")));
        p.addView(menuRow("in", "LinkedIn", "Aman Lohar — Stock Scorcher", () -> openUrl("https://www.linkedin.com/in/aman-lohar-a3ab47459/")));
        p.addView(menuRow("🌐", "Website", "stockscorcher.com — free classes aur course", () -> openUrl(SITE)));
        p.addView(menuRow("✉", "Family Form", "Free classes ke liye form bharo", () -> navigate("Form", true)));
        p.addView(space(10));
        LinearLayout rules = card();
        rules.addView(bold("Community ke Niyam", 17, TEXT)); rules.addView(space(8));
        rules.addView(txt("• Yahan sirf education hai — koi tip, koi guaranteed return nahi.\n• Koi paisa maange ya tip beche to samjho fraud hai, turant batao.\n• Apna password/OTP kisi ke saath share mat karo.\n• Sawal poochho, doosron ki madad karo, izzat se baat karo.", 13.5f, MUTED));
        p.addView(rules); p.addView(space(14));
        Button share = primaryBtn("⤴ Doston Ko Bhejo");
        share.setOnClickListener(v -> shareApp());
        p.addView(share, new LinearLayout.LayoutParams(-1, dp(52)));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- FONT SIZE + BIOMETRIC LOCK ----------
    private float fontScale = 1f;
    private String fontSizeText() {
        return fontScale < 0.95f ? "Chhota (90%)" : fontScale > 1.05f ? "Bada (115%)" : "Normal (100%)";
    }
    private void cycleFontSize() {
        fontScale = fontScale < 0.95f ? 1f : fontScale < 1.05f ? 1.15f : 0.9f;
        prefs().edit().putFloat("font_scale", fontScale).apply();
        toast("Font size: " + fontSizeText());
        if (api != null && api.isLoggedIn()) navigate(currentScreen.isEmpty() ? "Home" : currentScreen, false);
        else showAuth();
    }
    private boolean biometricEnabled() { return prefs().getBoolean("biometric_lock", false); }
    private void toggleBiometric() {
        if (biometricEnabled()) {
            prefs().edit().putBoolean("biometric_lock", false).apply();
            toast("Fingerprint lock band ho gaya");
            navigate(currentScreen.isEmpty() ? "Profile" : currentScreen, false);
            return;
        }
        promptBiometric(() -> {
            prefs().edit().putBoolean("biometric_lock", true).apply();
            toast("Fingerprint lock on ho gaya ✓");
            navigate(currentScreen.isEmpty() ? "Profile" : currentScreen, false);
        }, () -> toast("Fingerprint lock on nahi hua — phone me fingerprint/face set hai ya nahi check karo"));
    }
    private void promptBiometric(Runnable onOk, Runnable onFail) {
        if (Build.VERSION.SDK_INT < 30) { toast("Ye phone fingerprint lock support nahi karta"); onFail.run(); return; }
        try {
            android.hardware.biometrics.BiometricManager bm =
                    (android.hardware.biometrics.BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
            int can = bm == null ? -1 : bm.canAuthenticate(
                    android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
                    | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL);
            if (can != android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS) {
                toast("Phone me fingerprint/face ya screen lock set nahi hai");
                onFail.run(); return;
            }
            android.hardware.biometrics.BiometricPrompt prompt =
                    new android.hardware.biometrics.BiometricPrompt.Builder(this)
                            .setTitle("Stock Scorcher Unlock Karo")
                            .setSubtitle("Fingerprint, face ya phone PIN se kholo")
                            .setAllowedAuthenticators(
                                    android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
                                    | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                            .build();
            prompt.authenticate(new android.os.CancellationSignal(), getMainExecutor(),
                    new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(
                                android.hardware.biometrics.BiometricPrompt.AuthenticationResult result) {
                            runUi(onOk);
                        }
                        @Override public void onAuthenticationError(int errorCode, CharSequence errString) {
                            runUi(onFail);
                        }
                    });
        } catch (Exception e) { onFail.run(); }
    }
    private void showBiometricLock() {
        tab = "Lock"; currentScreen = "Lock";
        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        setContentView(root);
        applySystemInsets(root);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        col.setPadding(dp(32), 0, dp(32), 0);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.stock_scorcher_logo);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(110), dp(110));
        lp.gravity = Gravity.CENTER_HORIZONTAL;
        col.addView(logo, lp); col.addView(space(18));
        TextView h = bold("🔒 App Locked Hai", 24, TEXT); h.setGravity(Gravity.CENTER);
        col.addView(h); col.addView(space(8));
        TextView s = txt("Namaste, " + firstName() + ". Fingerprint, face ya phone PIN se unlock karo.", 14, MUTED);
        s.setGravity(Gravity.CENTER); col.addView(s); col.addView(space(24));
        Button unlock = primaryBtn("Unlock Karo  →");
        unlock.setOnClickListener(v -> promptBiometric(
                () -> navigate("Home", false),
                () -> toast("Unlock nahi hua — phir try karo")));
        col.addView(unlock, new LinearLayout.LayoutParams(-1, dp(56))); col.addView(space(12));
        Button logout = ghostBtn("Logout karke login karo");
        logout.setOnClickListener(v -> { api.logout(); authSignup = false; backStack.clear(); currentScreen = ""; showAuth(); });
        col.addView(logout, new LinearLayout.LayoutParams(-1, dp(48)));
        root.addView(col, new FrameLayout.LayoutParams(-1, -1));
        col.postDelayed(() -> promptBiometric(
                () -> navigate("Home", false),
                () -> { }), 400);
    }

    // ---------- GLOSSARY ----------
    private static final String[][] GLOSSARY = {
        {"Share", "Company me chhoti hissedari. Share kharidna matlab company ka chhota hissa lena."},
        {"Demat Account", "Shares ko electronic roop me rakhne wala account."},
        {"Trading Account", "Share kharidne-bechne ke liye istemal hone wala account."},
        {"Nifty 50", "Badi 50 companies ka index, market ki disha samajhne ke liye."},
        {"Sensex", "BSE ki badi 30 companies ka index."},
        {"Candlestick", "Ek samay me price kahan khula, band hua, upar-neeche gaya — ye dikhane wali candle."},
        {"Support", "Wo area jahan price ruk kar upar mud sakta hai."},
        {"Resistance", "Wo area jahan price ko upar jaane me rukawat mil sakti hai."},
        {"Trend", "Price ki aam disha — upar, neeche ya sideway."},
        {"Stop Loss", "Galat trade me nuksaan rokne ke liye pehle se tay price."},
        {"Target", "Munafa book karne ka pehle se socha hua level. Guarantee nahi hota."},
        {"Position Size", "Ek trade me kitni quantity / kitna paisa lagana hai."},
        {"Risk Management", "Nuksaan ko chhota rakhne ka plan — stop loss, position size, journal."},
        {"Market Order", "Turant current price par lagne wala order."},
        {"Limit Order", "Tumhare tay price par hi lagne wala order."},
        {"Stop Order", "Price ek level par pahunche to order active hota hai."},
        {"Intraday", "Ek hi din me kharid-bech karke band karna. Risk zyada hota hai."},
        {"Swing Trading", "Kuch din se kuch hafte tak plan ke saath hold karna."},
        {"Investment", "Lambe samay ke liye company me paisa lagana."},
        {"Portfolio", "Tumhare saare shares/investments ka sangrah."},
        {"Watchlist", "Seekhne/dekhne ke liye chune gaye shares ki apni list."},
        {"Paper Trading", "Bina asli paisa lagaye virtual practice karna."},
        {"Journal", "Har trade ki wajah, result aur seekh likhne ki diary."},
        {"Breakout", "Price ka support/resistance area ke bahar nikalna. Har breakout sahi nahi hota."},
        {"Volume", "Kitne shares kharide-beche gaye — bheed ka andaza."},
        {"Dividend", "Company ke munafe ka hissa jo shareholders ko mil sakta hai."},
        {"IPO", "Jab company pehli baar public ko share bechti hai."},
        {"Broker", "Wo company/platform jiske through share kharid-bech hoti hai."},
        {"SEBI", "Bharat ke share market ka regulator — niyam banata aur nazar rakhta hai."},
        {"Bullish / Bearish", "Bullish matlab upar ki ummeed, bearish matlab neeche ki ummeed. Ummeed, guarantee nahi."}};
    private void showGlossaryScreen() {
        shell("Home"); tab = "Glossary";
        LinearLayout p = page();
        p.addView(eyebrow("📖 GLOSSARY")); p.addView(bold("Shabdon ke Matlab", 28, TEXT));
        p.addView(txt("Market ke shabd asaan Hindi me. Search karo ya neeche padho.", 14, MUTED));
        p.addView(space(14));
        LinearLayout srow = hRow(); srow.setGravity(Gravity.CENTER_VERTICAL);
        srow.setPadding(dp(6), dp(6), dp(6), dp(6));
        srow.setBackground(roundStroke(CARD, 20, STROKE)); srow.setElevation(dp(6));
        EditText q = input("Shabd search karo… jaise stop loss");
        q.setText(glossaryQuery); q.setBackground(round(Color.TRANSPARENT, 14));
        srow.addView(q, new LinearLayout.LayoutParams(0, dp(46), 1));
        Button go = primaryBtn("Search");
        srow.addView(go, new LinearLayout.LayoutParams(dp(86), dp(46)));
        p.addView(srow); p.addView(space(16));
        LinearLayout list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL);
        p.addView(list);
        Runnable[] renderRef = new Runnable[1];
        renderRef[0] = () -> {
            list.removeAllViews();
            String query = glossaryQuery.trim().toLowerCase(Locale.ENGLISH);
            int shown = 0, total = 0;
            for (String[] g : GLOSSARY) {
                if (!query.isEmpty() && !(g[0] + " " + g[1]).toLowerCase(Locale.ENGLISH).contains(query)) continue;
                total++;
                if (shown >= glossaryLimit) continue;
                shown++;
                LinearLayout c = card(); c.setPadding(dp(16), dp(14), dp(16), dp(14));
                c.addView(bold(g[0], 16, TEXT)); c.addView(space(3));
                c.addView(txt(g[1], 13.5f, MUTED));
                list.addView(c); list.addView(space(10));
            }
            if (total == 0) {
                LinearLayout c = card();
                c.addView(txt("Is shabd ka matlab nahi mila. Doosra shabd try karo ya doubt bhejo.", 14, MUTED));
                c.addView(space(12));
                Button d = primaryBtn("Doubt Poochho  →");
                d.setOnClickListener(v -> navigate("Doubt", true));
                c.addView(d, new LinearLayout.LayoutParams(-1, dp(50)));
                list.addView(c);
            } else if (total > shown) {
                Button more = secondaryBtn("Aur Shabd Dikhao (" + (total - shown) + " bache)");
                more.setGravity(Gravity.CENTER);
                more.setOnClickListener(v -> { glossaryLimit += 15; renderRef[0].run(); });
                list.addView(more, new LinearLayout.LayoutParams(-1, dp(50)));
            }
        };
        go.setOnClickListener(v -> { glossaryQuery = q.getText().toString(); glossaryLimit = 15; renderRef[0].run(); });
        renderRef[0].run();
        content.addView(scroll(p)); animatePage(p);
    }

    private static final String[][] NOTES = {
        {"Day 1 — Market Basics","Share matlab company me chhoti hissedari. Demat account me shares electronic rehte hain, trading account se kharid-bikri hoti hai. Pehle seekho, paisa baad me."},
        {"Day 2 — Order Types","Market order turant current price par, limit order tumhare price par, stop order nuksaan rokne ke liye. Order lagane se pehle quantity aur price dobara check karo."},
        {"Day 3 — Candlestick","Green candle: close open se upar. Red candle: close open se neeche. Ek candle dekhkar faisla mat lo, poora chart aur trend dekho."},
        {"Day 4 — Support-Resistance","Support wo jagah jahan price ruk kar mud sakta hai, resistance jahan upar jaane me rukawat milti hai. Level line nahi, area hota hai."},
        {"Day 5 — Risk Management","Stop loss pehle tay karo. Ek trade me kul paisa ka chhota hissa hi risk karo. Galat hone par kitna jayega, ye pehle socho."},
        {"Day 6 — Paper Trading","Bina asli paisa lagaye practice karo. Har trade journal me likho: kyun liya, kya hua, kya seekha."},
        {"Day 7 — Checklist","Trade se pehle: trend kya hai, support-resistance kahan hai, stop loss kahan hai, position size kitna hai. Ek bhi jawab saaf nahi to trade nahi."}};
    private void showNotes() {
        shell("Free"); tab = "Notes";
        LinearLayout p = page();
        p.addView(eyebrow("BEGINNER NOTES")); p.addView(bold("Pehle 7 Din ke Notes", 26, TEXT));
        p.addView(txt("Har din ka card dabao, notes app me hi khulenge. Apna note bhi likh sakte ho — sab phone me save rehta hai, bina internet ke bhi padh sakte ho.", 13.5f, MUTED));
        p.addView(space(16));
        // Offline save card
        LinearLayout off = card();
        off.setBackground(glassBg(24, darkMode?Color.rgb(42,32,8):Color.rgb(255,247,224), GOLD));
        off.addView(chip("⬇ OFFLINE NOTES", Color.BLACK, GOLD)); off.addView(space(10));
        long savedAt = prefs().getLong("offline_notes_saved", 0);
        int personal = 0;
        for (int i = 0; i < NOTES.length; i++)
            if (!prefs().getString("my_note_" + i, "").trim().isEmpty()) personal++;
        off.addView(bold(savedAt > 0 ? "Notes phone me save hain ✓" : "Notes offline save karo", 17, TEXT));
        off.addView(space(4));
        off.addView(txt((savedAt > 0
                ? "Save kiye: " + new SimpleDateFormat("dd MMM yyyy, h:mm a", Locale.ENGLISH).format(new java.util.Date(savedAt)) + ". "
                : "Ek baar save karo, phir bina internet ke kabhi bhi padho. ")
                + "Tumhare apne notes: " + personal + " / " + NOTES.length, 13, MUTED));
        off.addView(space(12));
        Button saveAll = primaryBtn(savedAt > 0 ? "Phir se Offline Save Karo" : "⬇ Saare Notes Offline Save Karo");
        saveAll.setOnClickListener(v -> saveNotesOffline());
        off.addView(saveAll, new LinearLayout.LayoutParams(-1, dp(50)));
        p.addView(off); p.addView(space(16));
        for (int i = 0; i < NOTES.length; i++) {
            final int idx = i;
            LinearLayout c = card();
            c.addView(bold(NOTES[i][0], 17, TEXT));
            LinearLayout detail = new LinearLayout(this);
            detail.setOrientation(LinearLayout.VERTICAL);
            detail.setVisibility(View.GONE);
            TextView body = txt(NOTES[i][1], 13.5f, MUTED); body.setLineSpacing(dp(4), 1f);
            detail.addView(space(6)); detail.addView(body); detail.addView(space(12));
            detail.addView(bold("Mera note (offline save hota hai)", 13, TEXT)); detail.addView(space(6));
            EditText mine = input("Is din ke baare me apna note likho…");
            mine.setText(prefs().getString("my_note_" + idx, ""));
            mine.setSingleLine(false); mine.setMinLines(2); mine.setGravity(Gravity.TOP);
            detail.addView(mine, new LinearLayout.LayoutParams(-1, dp(72))); detail.addView(space(8));
            Button saveMine = secondaryBtn("Mera Note Save Karo"); saveMine.setGravity(Gravity.CENTER);
            saveMine.setOnClickListener(v -> {
                prefs().edit().putString("my_note_" + idx, mine.getText().toString().trim()).apply();
                toast("Note save ho gaya ✓ Offline milega");
            });
            detail.addView(saveMine, new LinearLayout.LayoutParams(-1, dp(46)));
            c.addView(detail);
            c.setOnClickListener(v -> detail.setVisibility(detail.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE));
            p.addView(c); p.addView(space(12));
        }
        p.addView(txt("Educational content only, not financial advice.", 11, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }
    private void saveNotesOffline() {
        run(() -> {
            try {
                File dir = new File(getFilesDir(), "notes");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, "stock-scorcher-beginner-notes.txt");
                FileWriter w = new FileWriter(f);
                w.write("Stock Scorcher — Pehle 7 Din ke Notes\nLearn | Analyze | Grow\n\n");
                for (int i = 0; i < NOTES.length; i++) {
                    w.write(NOTES[i][0] + "\n" + NOTES[i][1] + "\n");
                    String mine = prefs().getString("my_note_" + i, "").trim();
                    if (!mine.isEmpty()) w.write("Mera note: " + mine + "\n");
                    w.write("\n");
                }
                w.write("Educational content only, not financial advice.\n");
                w.close();
                prefs().edit().putLong("offline_notes_saved", System.currentTimeMillis()).apply();
                runUi(() -> { toast("Notes offline save ho gaye ✓"); showNotes(); });
            } catch (Exception e) {
                runUi(() -> message("Save nahi hua", "Phone storage me dikkat aayi. Phir try karo."));
            }
        });
    }
    private void showArticle() {
        shell("Home"); tab = "Article";
        LinearLayout p = page();
        p.addView(eyebrow("STOCK SCORCHER BLOG")); p.addView(bold(articleTitle, 24, TEXT)); p.addView(space(14));
        WebView web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        String css = "<style>body{font-family:sans-serif;font-size:16px;line-height:1.6;color:"
            + (darkMode ? "#e2e8f0" : "#0f1e3d") + ";margin:0}img{max-width:100%}a{color:#b45309}</style>";
        web.loadDataWithBaseURL(SITE, css + articleHtml, "text/html", "utf-8", null);
        p.addView(web, new LinearLayout.LayoutParams(-1, dp(560)));
        content.addView(scroll(p)); animatePage(p);
    }


    private void showForm() {
        shell("Free"); tab = "Form";
        LinearLayout p = page();
        p.addView(eyebrow("STOCK SCORCHER FAMILY")); p.addView(bold("Form Bharo", 26, TEXT));
        p.addView(txt("Form app ke andar hi khula hai — bharne ke baad free class access WhatsApp par milega.", 13.5f, MUTED));
        p.addView(space(14));
        WebView web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
        web.loadUrl(FORM_URL);
        p.addView(web, new LinearLayout.LayoutParams(-1, dp(620)));
        content.addView(scroll(p)); animatePage(p);
    }
    private double num(EditText e) { try { return Double.parseDouble(e.getText().toString().trim()); } catch (Exception ex) { return 0; } }
    private void showCalculators() {
        shell("Free"); tab = "Calculators";
        LinearLayout p = page();
        p.addView(eyebrow("FREE TOOLS")); p.addView(bold("Calculators", 28, TEXT));
        p.addView(txt("Seekhne ke liye tools — ye koi return ki guarantee nahi dete.", 13.5f, MUTED));
        p.addView(space(16));
        // SIP calculator
        LinearLayout sip = card(); sip.addView(bold("SIP Calculator", 19, TEXT));
        sip.addView(txt("Har mahine kitna, kitne saal, andaz return % — future value ka andaz.", 13, MUTED)); sip.addView(space(12));
        EditText sipAmt = input("Mahine ka amount ₹ (jaise 5000)"); sipAmt.setInputType(InputType.TYPE_CLASS_NUMBER);
        EditText sipYrs = input("Kitne saal (jaise 10)"); sipYrs.setInputType(InputType.TYPE_CLASS_NUMBER);
        EditText sipRet = input("Andaz return % saal ka (jaise 12)"); sipRet.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        sip.addView(sipAmt, new LinearLayout.LayoutParams(-1, dp(52))); sip.addView(space(8));
        sip.addView(sipYrs, new LinearLayout.LayoutParams(-1, dp(52))); sip.addView(space(8));
        sip.addView(sipRet, new LinearLayout.LayoutParams(-1, dp(52))); sip.addView(space(12));
        TextView sipOut = bold("", 15, TEXT);
        Button sipBtn = primaryBtn("Calculate Karo");
        sipBtn.setOnClickListener(v -> {
            double m = num(sipAmt), yrs = num(sipYrs), r = num(sipRet) / 1200.0; int n = (int) (yrs * 12);
            if (m <= 0 || n <= 0) { sipOut.setText("Amount aur saal sahi likho."); return; }
            double fv = r == 0 ? m * n : m * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
            sipOut.setText("Kul jama: ₹" + inr((int) (m * n)) + "\nAndaz value: ₹" + inr((int) fv)
                + "\nAndaz badhat: ₹" + inr((int) (fv - m * n)) + " (guarantee nahi)");
        });
        sip.addView(sipBtn, new LinearLayout.LayoutParams(-1, dp(50))); sip.addView(space(10)); sip.addView(sipOut);
        p.addView(sip); p.addView(space(16));
        // Position size
        LinearLayout pos = card(); pos.addView(bold("Position Size Calculator", 19, TEXT));
        pos.addView(txt("Capital, risk %, entry aur stop loss — kitne share lene hain.", 13, MUTED)); pos.addView(space(12));
        EditText cap = input("Kul capital ₹"); cap.setInputType(InputType.TYPE_CLASS_NUMBER);
        EditText risk = input("Risk % (jaise 1)"); risk.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText entry = input("Entry price ₹"); entry.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText stop = input("Stop loss price ₹"); stop.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{cap, risk, entry, stop}) { pos.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); pos.addView(space(8)); }
        TextView posOut = bold("", 15, TEXT);
        Button posBtn = primaryBtn("Quantity Nikalo");
        posBtn.setOnClickListener(v -> {
            double c = num(cap), rk = num(risk), en = num(entry), st = num(stop);
            double perShare = Math.abs(en - st);
            if (c <= 0 || rk <= 0 || perShare <= 0) { posOut.setText("Saari details sahi likho."); return; }
            int qty = (int) ((c * rk / 100.0) / perShare);
            posOut.setText("Quantity: " + qty + " share\nRisk amount: ₹" + inr((int) (c * rk / 100.0))
                + "\nTrade value: ₹" + inr((int) (qty * en)));
        });
        pos.addView(posBtn, new LinearLayout.LayoutParams(-1, dp(50))); pos.addView(space(10)); pos.addView(posOut);
        p.addView(pos); p.addView(space(16));
        // % change
        LinearLayout pc = card(); pc.addView(bold("Percentage Change", 19, TEXT)); pc.addView(space(12));
        EditText from = input("Purani price ₹"); from.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText to = input("Nayi price ₹"); to.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        pc.addView(from, new LinearLayout.LayoutParams(-1, dp(52))); pc.addView(space(8));
        pc.addView(to, new LinearLayout.LayoutParams(-1, dp(52))); pc.addView(space(12));
        TextView pcOut = bold("", 15, TEXT);
        Button pcBtn = primaryBtn("% Nikalo");
        pcBtn.setOnClickListener(v -> {
            double f = num(from), t = num(to);
            if (f <= 0) { pcOut.setText("Purani price sahi likho."); return; }
            pcOut.setText(String.format("Change: %.2f%%", (t - f) / f * 100.0));
        });
        pc.addView(pcBtn, new LinearLayout.LayoutParams(-1, dp(50))); pc.addView(space(10)); pc.addView(pcOut);
        p.addView(pc); p.addView(space(16));
                // Brokerage + charges (andaz)
        LinearLayout brk = card(); brk.addView(bold("Brokerage + Charges (Andaz)", 19, TEXT));
        brk.addView(txt("Buy price, sell price, quantity aur ek order ki brokerage — delivery aur intraday dono ka andaz kharcha aur net P&L.", 13, MUTED)); brk.addView(space(12));
        EditText brkBuy = input("Buy price ₹"); brkBuy.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText brkSell = input("Sell price ₹"); brkSell.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText brkQty = input("Quantity"); brkQty.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText brkFee = input("Brokerage per order ₹ (jaise 20, delivery me 0 bhi ho sakta hai)"); brkFee.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{brkBuy, brkSell, brkQty, brkFee}) { brk.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); brk.addView(space(8)); }
        TextView brkOut = bold("", 14, TEXT);
        Button brkBtn = primaryBtn("Kharcha Nikalo");
        brkBtn.setOnClickListener(v -> {
            double bp = num(brkBuy), sp = num(brkSell), q = num(brkQty), fee = num(brkFee);
            if (bp <= 0 || sp <= 0 || q <= 0) { brkOut.setText("Buy, sell aur quantity sahi likho."); return; }
            double buyVal = bp * q, sellVal = sp * q, gross = sellVal - buyVal;
            // Delivery andaz: STT 0.1% dono taraf, stamp 0.015% buy, DP ~15
            double dBrok = fee * 2, dStt = 0.001 * (buyVal + sellVal);
            double dExch = 0.0000297 * (buyVal + sellVal), dSebi = 0.000001 * (buyVal + sellVal);
            double dStamp = 0.00015 * buyVal, dGst = 0.18 * (dBrok + dExch + dSebi), dDp = 15;
            double dTotal = dBrok + dStt + dExch + dSebi + dStamp + dGst + dDp;
            // Intraday andaz: STT 0.025% sirf sell, stamp 0.003% buy, DP nahi
            double iBrok = fee * 2, iStt = 0.00025 * sellVal;
            double iExch = 0.0000297 * (buyVal + sellVal), iSebi = 0.000001 * (buyVal + sellVal);
            double iStamp = 0.00003 * buyVal, iGst = 0.18 * (iBrok + iExch + iSebi);
            double iTotal = iBrok + iStt + iExch + iSebi + iStamp + iGst;
            brkOut.setText("Gross P&L: " + (gross >= 0 ? "+" : "") + money(gross)
                + "\n\nDelivery — kul kharcha andaz: " + money(dTotal)
                + "\n  Brokerage " + money(dBrok) + " • STT " + money(dStt) + " • GST " + money(dGst) + " • baaki " + money(dExch + dSebi + dStamp + dDp)
                + "\n  Net P&L: " + ((gross - dTotal) >= 0 ? "+" : "") + money(gross - dTotal)
                + "\n\nIntraday — kul kharcha andaz: " + money(iTotal)
                + "\n  Brokerage " + money(iBrok) + " • STT " + money(iStt) + " • GST " + money(iGst) + " • baaki " + money(iExch + iSebi + iStamp)
                + "\n  Net P&L: " + ((gross - iTotal) >= 0 ? "+" : "") + money(gross - iTotal)
                + "\n\nYe andaz hai — asli kharcha broker ke contract note me hota hai, rates badal sakte hain.");
        });
        brk.addView(brkBtn, new LinearLayout.LayoutParams(-1, dp(50))); brk.addView(space(10)); brk.addView(brkOut);
        p.addView(brk); p.addView(space(16));
        // Risk : Reward
        LinearLayout rr = card(); rr.addView(bold("Risk : Reward Calculator", 19, TEXT));
        rr.addView(txt("Entry, stop loss aur target — ek rupaye risk par kitna reward ka plan hai.", 13, MUTED)); rr.addView(space(12));
        EditText rrEntry = input("Entry price ₹"); rrEntry.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText rrStop = input("Stop loss price ₹"); rrStop.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText rrTarget = input("Target price ₹"); rrTarget.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{rrEntry, rrStop, rrTarget}) { rr.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); rr.addView(space(8)); }
        TextView rrOut = bold("", 15, TEXT);
        Button rrBtn = primaryBtn("Ratio Nikalo");
        rrBtn.setOnClickListener(v -> {
            double en = num(rrEntry), st = num(rrStop), tg = num(rrTarget);
            double rrRisk = Math.abs(en - st), reward = Math.abs(tg - en);
            if (en <= 0 || rrRisk <= 0 || reward <= 0) { rrOut.setText("Entry, stop loss aur target sahi likho."); return; }
            double ratio = reward / rrRisk;
            rrOut.setText("Risk per share: " + money(rrRisk) + "\nReward per share: " + money(reward)
                + "\nRisk : Reward = 1 : " + String.format(Locale.ENGLISH, "%.2f", ratio)
                + (ratio >= 2 ? "\nPlan ka ratio theek disha me hai — phir bhi guarantee kuch nahi."
                   : ratio >= 1 ? "\nRatio kam hai — plan dobara socho, jaldi mat karo."
                   : "\nReward risk se kam hai — aisa plan aam taur par theek nahi mana jata."));
        });
        rr.addView(rrBtn, new LinearLayout.LayoutParams(-1, dp(50))); rr.addView(space(10)); rr.addView(rrOut);
        p.addView(rr); p.addView(space(16));
        // Average price
        LinearLayout avg = card(); avg.addView(bold("Average Price Calculator", 19, TEXT));
        avg.addView(txt("Do baar kharida ho to kul average price kya bani.", 13, MUTED)); avg.addView(space(12));
        EditText avgQ1 = input("Pehli quantity"); avgQ1.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText avgP1 = input("Pehli price ₹"); avgP1.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText avgQ2 = input("Doosri quantity"); avgQ2.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText avgP2 = input("Doosri price ₹"); avgP2.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{avgQ1, avgP1, avgQ2, avgP2}) { avg.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); avg.addView(space(8)); }
        TextView avgOut = bold("", 15, TEXT);
        Button avgBtn = primaryBtn("Average Nikalo");
        avgBtn.setOnClickListener(v -> {
            double q1 = num(avgQ1), p1 = num(avgP1), q2 = num(avgQ2), p2 = num(avgP2);
            if (q1 <= 0 || p1 <= 0 || q2 < 0 || (q2 > 0 && p2 <= 0)) { avgOut.setText("Quantity aur price sahi likho."); return; }
            double totalQ = q1 + q2, totalVal = q1 * p1 + q2 * p2;
            avgOut.setText("Kul quantity: " + (totalQ == Math.floor(totalQ) ? String.valueOf((long) totalQ) : String.valueOf(totalQ))
                + "\nKul paisa: " + money(totalVal)
                + "\nAverage price: ₹" + String.format(Locale.ENGLISH, "%.2f", totalVal / totalQ));
        });
        avg.addView(avgBtn, new LinearLayout.LayoutParams(-1, dp(50))); avg.addView(space(10)); avg.addView(avgOut);
        p.addView(avg); p.addView(space(16));
        // CAGR + Lumpsum
        LinearLayout cagr = card(); cagr.addView(bold("CAGR Calculator", 19, TEXT));
        cagr.addView(txt("Shuru ka paisa, aakhir ka paisa aur saal — har saal average kitna % badha.", 13, MUTED)); cagr.addView(space(12));
        EditText cgStart = input("Shuru ka amount ₹"); cgStart.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText cgEnd = input("Aakhir ka amount ₹"); cgEnd.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText cgYrs = input("Kitne saal"); cgYrs.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{cgStart, cgEnd, cgYrs}) { cagr.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); cagr.addView(space(8)); }
        TextView cgOut = bold("", 15, TEXT);
        Button cgBtn = primaryBtn("CAGR Nikalo");
        cgBtn.setOnClickListener(v -> {
            double s = num(cgStart), e2 = num(cgEnd), y = num(cgYrs);
            if (s <= 0 || e2 <= 0 || y <= 0) { cgOut.setText("Amount aur saal sahi likho."); return; }
            double c = (Math.pow(e2 / s, 1.0 / y) - 1) * 100.0;
            cgOut.setText("CAGR: " + String.format(Locale.ENGLISH, "%.2f", c) + "% per saal"
                + "\nKul badhat: " + ((e2 - s) >= 0 ? "+" : "") + money(e2 - s)
                + " (" + String.format(Locale.ENGLISH, "%.1f", (e2 - s) * 100.0 / s) + "%)"
                + "\nPichhla return aage ka vaada nahi hota.");
        });
        cagr.addView(cgBtn, new LinearLayout.LayoutParams(-1, dp(50))); cagr.addView(space(10)); cagr.addView(cgOut);
        p.addView(cagr); p.addView(space(16));
        LinearLayout lump = card(); lump.addView(bold("Lumpsum / Compound Calculator", 19, TEXT));
        lump.addView(txt("Ek baar paisa lagao to andaz return par kitna ban sakta hai.", 13, MUTED)); lump.addView(space(12));
        EditText luAmt = input("Amount ₹"); luAmt.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText luRet = input("Andaz return % saal ka"); luRet.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText luYrs = input("Kitne saal"); luYrs.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        for (EditText e : new EditText[]{luAmt, luRet, luYrs}) { lump.addView(e, new LinearLayout.LayoutParams(-1, dp(52))); lump.addView(space(8)); }
        TextView luOut = bold("", 15, TEXT);
        Button luBtn = primaryBtn("Andaz Nikalo");
        luBtn.setOnClickListener(v -> {
            double a = num(luAmt), r = num(luRet), y = num(luYrs);
            if (a <= 0 || y <= 0) { luOut.setText("Amount aur saal sahi likho."); return; }
            double fv = a * Math.pow(1 + r / 100.0, y);
            luOut.setText("Andaz value: " + money(fv) + "\nAndaz badhat: " + money(fv - a) + " (guarantee nahi)");
        });
        lump.addView(luBtn, new LinearLayout.LayoutParams(-1, dp(50))); lump.addView(space(10)); lump.addView(luOut);
        p.addView(lump); p.addView(space(16));
        // Dividend yield
        LinearLayout div = card(); div.addView(bold("Dividend Yield Calculator", 19, TEXT));
        div.addView(txt("Share price aur saal bhar ka dividend per share — yield kitna % hai.", 13, MUTED)); div.addView(space(12));
        EditText divPrice = input("Share price ₹"); divPrice.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        EditText divAmt = input("Saal ka dividend per share ₹"); divAmt.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        div.addView(divPrice, new LinearLayout.LayoutParams(-1, dp(52))); div.addView(space(8));
        div.addView(divAmt, new LinearLayout.LayoutParams(-1, dp(52))); div.addView(space(12));
        TextView divOut = bold("", 15, TEXT);
        Button divBtn = primaryBtn("Yield Nikalo");
        divBtn.setOnClickListener(v -> {
            double pr = num(divPrice), d = num(divAmt);
            if (pr <= 0 || d < 0) { divOut.setText("Price sahi likho."); return; }
            divOut.setText("Dividend Yield: " + String.format(Locale.ENGLISH, "%.2f", d * 100.0 / pr) + "%"
                + "\nDividend har saal milega, iski guarantee nahi hoti.");
        });
        div.addView(divBtn, new LinearLayout.LayoutParams(-1, dp(50))); div.addView(space(10)); div.addView(divOut);
        p.addView(div); p.addView(space(16));
        p.addView(txt("Educational tools only, not financial advice.", 11, MUTED));
        content.addView(scroll(p)); animatePage(p);
    }

    // ---------- Purchase dialogs + Razorpay (integration unchanged) ----------
    private void courseDialog(Course c) {
        LinearLayout box = dialogBox();
        box.addView(chip(c.badge, Color.BLACK, GOLD));
        box.addView(space(10));
        box.addView(bold(c.name, 23, TEXT));
        box.addView(space(6));
        box.addView(txt(c.desc, 14, MUTED));
        box.addView(space(8));
        box.addView(txt(c.meta + " • App + Website access", 12.5f, MUTED));
        box.addView(space(16));
        LinearLayout row = hRow();
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(bold("₹" + inr(c.price), 30, TEXT), new LinearLayout.LayoutParams(0, -2, 1));
        row.addView(txt("One-time payment", 12, MUTED));
        box.addView(row);
        box.addView(space(14));
        Button buy = primaryBtn("Abhi Kharido — ₹" + inr(c.price));
        box.addView(buy, new LinearLayout.LayoutParams(-1, dp(54)));
        box.addView(space(8));
        Button cancel = ghostBtn("Baad me");
        box.addView(cancel, new LinearLayout.LayoutParams(-1, dp(48)));
        box.addView(space(6));
        TextView note = txt("Secure payment Razorpay se • Education only, no tips", 11, MUTED);
        note.setGravity(Gravity.CENTER);
        box.addView(note);
        PopupWindow pw = sheet(box);
        buy.setOnClickListener(v -> { pw.dismiss(); startPayment("course", c.id, c.name, c.price); });
        cancel.setOnClickListener(v -> pw.dismiss());
        pw.showAtLocation(root, Gravity.BOTTOM, 0, 0);
    }

    private void planDialog(Plan plan) {
        LinearLayout box = dialogBox();
        box.addView(chip(plan.badge, Color.BLACK, GREEN));
        box.addView(space(10));
        box.addView(bold(plan.name + " Membership", 23, TEXT));
        box.addView(space(6));
        box.addView(txt(plan.desc, 14, MUTED));
        box.addView(space(16));
        LinearLayout row = hRow();
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(bold("₹" + inr(plan.price) + " " + plan.per, 28, TEXT),
                new LinearLayout.LayoutParams(0, -2, 1));
        box.addView(row);
        box.addView(space(14));
        Button buy = primaryBtn("Membership Lo — ₹" + inr(plan.price));
        box.addView(buy, new LinearLayout.LayoutParams(-1, dp(54)));
        box.addView(space(8));
        Button cancel = ghostBtn("Baad me");
        box.addView(cancel, new LinearLayout.LayoutParams(-1, dp(48)));
        box.addView(space(6));
        TextView note = txt("Secure payment Razorpay se • Education only, no tips", 11, MUTED);
        note.setGravity(Gravity.CENTER);
        box.addView(note);
        PopupWindow pw = sheet(box);
        buy.setOnClickListener(v -> { pw.dismiss(); startPayment("membership", plan.name, plan.name + " Membership", plan.price); });
        cancel.setOnClickListener(v -> pw.dismiss());
        pw.showAtLocation(root, Gravity.BOTTOM, 0, 0);
    }

    private void startPayment(String type, String id, String name, int price) {
        if (!api.isLoggedIn()) { showAuth(); return; }
        pendingType = type; pendingId = id; pendingName = name; pendingPrice = price;
        toast("Secure payment taiyaar ho raha hai…");
        run(() -> {
            try {
                JSONObject order = api.createOrder(type, id);
                String orderId = order.optString("id");
                int amount = order.optInt("amount", price * 100);
                runUi(() -> openRazorpay(orderId, amount, name));
            } catch (Exception e) { runUi(() -> message("Payment shuru nahi hua", e.getMessage())); }
        });
    }

    private void openRazorpay(String orderId, int amount, String name) {
        try {
            Checkout checkout = new Checkout();
            checkout.setKeyID("rzp_live_TB6ROKtV9GwMGv");
            JSONObject o = new JSONObject();
            o.put("name", "Stock Scorcher");
            o.put("description", name);
            o.put("order_id", orderId);
            o.put("currency", "INR");
            o.put("amount", amount);
            JSONObject pre = new JSONObject();
            pre.put("name", displayName());
            pre.put("email", api.getEmail());
            o.put("prefill", pre);
            JSONObject theme = new JSONObject();
            theme.put("color", "#facc15");
            o.put("theme", theme);
            checkout.open(this, o);
        } catch (Exception e) { message("Payment shuru nahi hua", e.getMessage()); }
    }

    @Override public void onPaymentSuccess(String paymentId, PaymentData data) {
        String orderId = data != null ? data.getOrderId() : "";
        String signature = data != null ? data.getSignature() : "";
        run(() -> {
            try {
                // Backend verifies signature + writes entitlement itself
                // (Firestore rules deny client paid writes), so no client save.
                boolean ok = api.verifyPayment(orderId, paymentId, signature, pendingPrice, null);
                if (!ok) throw new Exception("Payment verify nahi hua.");
                runUi(() -> {
                    message("Payment ho gaya ✓", "Tumhara access account me sync ho gaya hai. Seekhna shuru karo!");
                    showTab("Courses");
                });
            } catch (Exception e) {
                runUi(() -> message("Verify nahi hua", "Payment kata ho to WhatsApp support par batao. " + e.getMessage()));
            }
        });
    }

    @Override public void onPaymentError(int code, String response, PaymentData data) {
        message("Payment pura nahi hua", "Payment cancel ya fail ho gaya. Paisa kata ho to WhatsApp support par batao. (" + code + ")");
    }

    // ---------- AUTH (premium login / signup) ----------
    private void showAuth() {
        tab = "Auth";
        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        setContentView(root);
        applySystemInsets(root);

        ScrollView sc = new ScrollView(this);
        sc.setFillViewport(true);
        LinearLayout p = new LinearLayout(this);
        p.setOrientation(LinearLayout.VERTICAL);
        p.setPadding(dp(24), dp(30), dp(24), dp(30));
        sc.addView(p);
        root.addView(sc, new FrameLayout.LayoutParams(-1, -1));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.stock_scorcher_logo);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(dp(96), dp(96));
        logoLp.gravity = Gravity.CENTER_HORIZONTAL;
        p.addView(logo, logoLp);
        p.addView(space(14));
        TextView brand = bold("STOCK SCORCHER", 15, GOLD_D);
        brand.setGravity(Gravity.CENTER);
        brand.setLetterSpacing(0.18f);
        p.addView(brand);
        p.addView(space(6));
        TextView h = bold(authSignup ? "Account banao,\nseekhna shuru karo" : "Welcome back,\nStudent", 29, TEXT);
        h.setGravity(Gravity.CENTER);
        h.setLineSpacing(dp(2), 1f);
        p.addView(h);
        p.addView(space(8));
        TextView sub = txt("Stock market education in Hindi.\nNo tips • No return promises • Sirf seekhna", 13.5f, MUTED);
        sub.setGravity(Gravity.CENTER);
        sub.setLineSpacing(dp(3), 1f);
        p.addView(sub);
        p.addView(space(22));

        // Segmented toggle
        LinearLayout toggle = new LinearLayout(this);
        toggle.setOrientation(LinearLayout.HORIZONTAL);
        toggle.setPadding(dp(5), dp(5), dp(5), dp(5));
        toggle.setBackground(round(CARD_2, 18));
        Button loginTab = segmentBtn("Login", !authSignup);
        Button signupTab = segmentBtn("Sign Up", authSignup);
        toggle.addView(loginTab, new LinearLayout.LayoutParams(0, dp(46), 1));
        toggle.addView(signupTab, new LinearLayout.LayoutParams(0, dp(46), 1));
        loginTab.setOnClickListener(v -> { if (authSignup) { authSignup = false; showAuth(); } });
        signupTab.setOnClickListener(v -> { if (!authSignup) { authSignup = true; showAuth(); } });
        p.addView(toggle);
        p.addView(space(18));

        EditText name = input("Tumhara naam");
        EditText email = input("Email address");
        email.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
        EditText pass = input("Password (kam se kam 6 akshar)");
        pass.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);

        if (authSignup) {
            p.addView(fieldLabel("Naam"));
            p.addView(name, new LinearLayout.LayoutParams(-1, dp(56)));
            p.addView(space(12));
        }
        p.addView(fieldLabel("Email"));
        p.addView(email, new LinearLayout.LayoutParams(-1, dp(56)));
        p.addView(space(12));
        p.addView(fieldLabel("Password"));
        p.addView(pass, new LinearLayout.LayoutParams(-1, dp(56)));
        p.addView(space(18));

        Button main = primaryBtn(authSignup ? "Account Banao  →" : "Login Karo  →");
        p.addView(main, new LinearLayout.LayoutParams(-1, dp(56)));
        main.setOnClickListener(v -> authAction(name, email, pass, main));

        if (!authSignup) {
            p.addView(space(6));
            Button forgot = ghostBtn("Password bhool gaye?");
            p.addView(forgot, new LinearLayout.LayoutParams(-1, dp(44)));
            forgot.setOnClickListener(v -> {
                String e = email.getText().toString().trim();
                if (e.isEmpty()) { toast("Pehle email likho"); return; }
                run(() -> {
                    try {
                        api.resetPassword(e);
                        runUi(() -> message("Email bhej diya", "Password reset ka link tumhare email par bheja gaya hai."));
                    } catch (Exception ex) { runUi(() -> message("Reset nahi hua", ex.getMessage())); }
                });
            });
        }
        p.addView(space(16));

        // Free classes card
        LinearLayout free = gradientCard();
        free.addView(chip("FREE • DAY 1-3", Color.BLACK, GOLD));
        free.addView(space(8));
        free.addView(bold("Pehle free me seekho", 19, Color.WHITE));
        free.addView(txt("Account banakar free classes ka access lo — bina paisa lagaye.", 13, Color.rgb(210, 214, 226)));
        free.addView(space(12));
        Button freeBtn = secondaryBtn("Free Classes Dekho");
        freeBtn.setGravity(Gravity.CENTER);
        freeBtn.setOnClickListener(v -> toast("Pehle account banao — free classes app ke andar hi milengi"));
        free.addView(freeBtn, new LinearLayout.LayoutParams(-1, dp(50)));
        p.addView(free);
        p.addView(space(18));

        TextView trust = txt("21-Day Structured Modules  •  Hindi + English\nLive Doubt Sessions  •  Har Day Revision Quiz", 12.5f, MUTED);
        trust.setGravity(Gravity.CENTER);
        trust.setLineSpacing(dp(4), 1f);
        p.addView(trust);
        p.addView(space(12));
        TextView disc = txt("Educational content only, not financial advice.", 11, MUTED);
        disc.setGravity(Gravity.CENTER);
        p.addView(disc);
    }

    private Button segmentBtn(String text, boolean selected) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(14);
        b.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        b.setTextColor(selected ? Color.WHITE : MUTED);
        b.setBackground(selected ? round(NAVY, 14) : round(Color.TRANSPARENT, 14));
        b.setMinHeight(0);
        b.setPadding(0, 0, 0, 0);
        return b;
    }

    private void authAction(EditText name, EditText email, EditText pass, Button main) {
        String e = email.getText().toString().trim();
        String pw = pass.getText().toString();
        String n = name.getText().toString().trim();
        if (authSignup && n.length() < 2) { toast("Apna naam likho"); return; }
        if (!e.contains("@") || pw.length() < 6) {
            message("Details check karo", "Sahi email aur kam se kam 6 akshar ka password likho.");
            return;
        }
        main.setEnabled(false);
        main.setText("Ruko, ho raha hai…");
        run(() -> {
            try {
                if (authSignup) api.register(n, e, pw); else api.login(e, pw);
                runUi(() -> { backStack.clear(); navigate(authSignup && !onboardingDone() ? "Welcome" : "Home", false); });
            } catch (Exception ex) {
                runUi(() -> {
                    main.setEnabled(true);
                    main.setText(authSignup ? "Account Banao  →" : "Login Karo  →");
                    message(authSignup ? "Account nahi bana" : "Login nahi hua", friendlyAuthError(ex.getMessage()));
                });
            }
        });
    }

    private String friendlyAuthError(String m) {
        if (m == null) return "Kuch gadbad ho gayi, phir try karo.";
        if (m.contains("EMAIL_EXISTS")) return "Is email se account pehle se hai — Login karo.";
        if (m.contains("INVALID_LOGIN_CREDENTIALS") || m.contains("INVALID_PASSWORD") || m.contains("EMAIL_NOT_FOUND"))
            return "Email ya password galat hai. Check karke phir try karo.";
        if (m.contains("WEAK_PASSWORD")) return "Password kamzor hai — lamba password rakho.";
        return m;
    }

    // ---------- Premium splash ----------
    private void showSplash() {
        root = new FrameLayout(this);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.rgb(23,42,84), NAVY, Color.rgb(7,14,32)}));
        setContentView(root);
        applySystemInsets(root);
        GlowView splashGlow = new GlowView(this);
        root.addView(splashGlow, new FrameLayout.LayoutParams(-1, dp(460), Gravity.TOP));
        ChartView splashChart = new ChartView(this);
        splashChart.setAlpha(0.5f);
        FrameLayout.LayoutParams scLp = new FrameLayout.LayoutParams(-1, dp(190), Gravity.BOTTOM);
        scLp.setMargins(dp(18), 0, dp(18), dp(54));
        root.addView(splashChart, scLp);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        col.setPadding(dp(32), 0, dp(32), 0);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.stock_scorcher_logo);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(150), dp(150));
        lp.gravity = Gravity.CENTER_HORIZONTAL;
        col.addView(logo, lp);
        col.addView(space(18));
        TextView brand = bold("STOCK SCORCHER", 22, Color.WHITE);
        brand.setGravity(Gravity.CENTER);
        brand.setLetterSpacing(0.22f);
        col.addView(brand);
        col.addView(space(8));
        View line = new View(this);
        line.setBackground(round(GOLD, 2));
        LinearLayout.LayoutParams lineLp = new LinearLayout.LayoutParams(dp(64), dp(3));
        lineLp.gravity = Gravity.CENTER_HORIZONTAL;
        col.addView(line, lineLp);
        col.addView(space(10));
        TextView tag = txt("LEARN  •  ANALYZE  •  GROW", 12, Color.rgb(253,224,71));
        tag.setGravity(Gravity.CENTER);
        tag.setLetterSpacing(0.18f);
        col.addView(tag);
        col.addView(space(6));
        TextView sub = txt("Stock Market Education in Hindi", 13, Color.rgb(203,213,235));
        sub.setGravity(Gravity.CENTER);
        col.addView(sub);
        root.addView(col, new FrameLayout.LayoutParams(-1, -1));
        col.setAlpha(0f);
        col.setScaleX(0.96f);
        col.setScaleY(0.96f);
        col.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(550).start();
        root.postDelayed(() -> {
            if (!api.isLoggedIn()) showAuth();
            else if (biometricEnabled() && Build.VERSION.SDK_INT >= 30) showBiometricLock();
            else navigate("Home", false);
        }, 800);
    }

    // ---------- UI helpers (design system) ----------
    private LinearLayout page() {
        LinearLayout p = new LinearLayout(this);
        p.setOrientation(LinearLayout.VERTICAL);
        p.setPadding(dp(20), dp(10), dp(20), dp(104));
        return p;
    }
    private ScrollView scroll(View v) {
        ScrollView s = new ScrollView(this);
        s.setFillViewport(true);
        s.setClipToPadding(false);
        s.setVerticalScrollBarEnabled(false);
        s.addView(v);
        return s;
    }
    private LinearLayout hRow() {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        return r;
    }
    private LinearLayout.LayoutParams halfLp(boolean second) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        if (second) lp.setMargins(dp(10), 0, 0, 0);
        return lp;
    }
    private LinearLayout card() {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(dp(18), dp(18), dp(18), dp(18));
        c.setBackground(glassBg(20, CARD, STROKE));
        c.setElevation(dp(3));
        return c;
    }
    private GradientDrawable thumbGradient(String id) {
        int[] cols;
        if ("premium".equals(id)) cols = new int[]{Color.rgb(30,58,138), Color.rgb(124,58,237)};
        else if ("pro-mentorship".equals(id)) cols = new int[]{Color.rgb(190,24,93), Color.rgb(249,115,22)};
        else if ("free".equals(id)) cols = new int[]{Color.rgb(5,150,105), Color.rgb(13,148,136)};
        else if ("Yearly".equals(id)) cols = new int[]{Color.rgb(109,40,217), Color.rgb(219,39,119)};
        else if ("Monthly".equals(id)) cols = new int[]{Color.rgb(2,132,199), Color.rgb(37,99,235)};
        else cols = new int[]{Color.rgb(217,119,6), Color.rgb(220,38,38)};
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, cols);
        g.setCornerRadius(dp(16)); return g;
    }
    private GradientDrawable glassBg(int radius, int base, int stroke) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{base, base});
        g.setCornerRadius(dp(radius));
        g.setStroke(dp(1), stroke);
        return g;
    }
    private GradientDrawable goldGradient(int radius) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.rgb(253,224,71), GOLD, GOLD_D});
        g.setCornerRadius(dp(radius));
        g.setStroke(dp(1), Color.rgb(255,236,150));
        return g;
    }
    private GradientDrawable ambientBg() {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                darkMode ? new int[]{Color.rgb(13,20,40), BG, Color.rgb(5,8,18)}
                         : new int[]{Color.rgb(255,251,235), BG, Color.rgb(238,242,255)});
        return g;
    }
    private GradientDrawable ringOval() {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.rgb(253,224,71), GOLD, GOLD_D});
        g.setShape(GradientDrawable.OVAL);
        g.setStroke(dp(2), Color.rgb(255,240,170));
        return g;
    }
    private View statsRow() {
        LinearLayout row = hRow();
        String[][] stats = {{"21", "Modules"}, {"Day 1-3", "FREE Classes"}, {"Hindi", "Asaan Bhasha"}};
        for (int i = 0; i < stats.length; i++) {
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER);
            box.setPadding(dp(6), dp(12), dp(6), dp(12));
            box.setBackground(glassBg(18, darkMode?Color.rgb(26,34,56):Color.WHITE, STROKE));
            box.setElevation(dp(6));
            TextView v = bold(stats[i][0], 17, darkMode?Color.rgb(253,224,71):NAVY); v.setGravity(Gravity.CENTER);
            TextView l = txt(stats[i][1], 10.5f, MUTED); l.setGravity(Gravity.CENTER);
            box.addView(v); box.addView(l);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
            if (i > 0) lp.setMargins(dp(10), 0, 0, 0);
            row.addView(box, lp);
        }
        return row;
    }
    private View dailyLessonCard() {
        String[][] lessons = {
            {"Support aur Resistance", "Chart par wo jagah jahan price rukta ya mudta hai — pehchanna seekho."},
            {"Stop Loss kyun zaroori hai", "Galat trade me nuksaan chhota rakhna hi asli skill hai."},
            {"Candlestick ki bhasha", "Ek candle buyer aur seller ki ladai ki kahani batati hai."},
            {"Position Size", "Kitna paisa lagana hai, ye faisla emotion se nahi, plan se hota hai."},
            {"Trend pehchano", "Upar, neeche ya sideway — pehle direction, phir decision."},
            {"Risk pehle, reward baad me", "Har trade se pehle ye socho: galat hua to kitna jayega?"},
            {"Journal likho", "Apni galtiyan likhne wala student hi tez seekhta hai."}
        };
        int idx = (int) ((System.currentTimeMillis() / 86400000L) % lessons.length);
        LinearLayout c = card();
        c.setBackground(glassBg(24, darkMode?Color.rgb(42,32,8):Color.rgb(255,247,224), GOLD));
        LinearLayout top = hRow(); top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(chip("☀ AAJ KA LESSON", Color.BLACK, GOLD));
        TextView day = txt("Roz 2 minute", 11, MUTED); day.setGravity(Gravity.END);
        top.addView(day, new LinearLayout.LayoutParams(0, -2, 1));
        c.addView(top); c.addView(space(10));
        c.addView(bold(lessons[idx][0], 19, TEXT));
        c.addView(space(4));
        c.addView(txt(lessons[idx][1], 13, MUTED));
        c.addView(space(12));
        Button b = secondaryBtn("Free Class se Shuru Karo  →");
        b.setGravity(Gravity.CENTER);
        b.setOnClickListener(v -> showTab("Free"));
        c.addView(b, new LinearLayout.LayoutParams(-1, dp(48)));
        return c;
    }
    private View learningPath() {
        String[][] phases = {
            {"1", "Neev", "Market, Demat, order types"},
            {"2", "Chart Samjho", "Candlestick, support-resistance, trend"},
            {"3", "Risk Control", "Stop loss, position size, journal"},
            {"4", "Practice", "Paper trading aur revision quiz"}
        };
        LinearLayout c = card();
        for (int i = 0; i < phases.length; i++) {
            LinearLayout row = hRow();
            LinearLayout rail = new LinearLayout(this);
            rail.setOrientation(LinearLayout.VERTICAL);
            rail.setGravity(Gravity.CENTER_HORIZONTAL);
            TextView num = bold(phases[i][0], 15, Color.BLACK);
            num.setGravity(Gravity.CENTER);
            num.setBackground(ringOval());
            num.setElevation(dp(6));
            rail.addView(num, new LinearLayout.LayoutParams(dp(38), dp(38)));
            if (i < phases.length - 1) {
                View line = new View(this);
                line.setBackground(round(STROKE, 2));
                LinearLayout.LayoutParams llp = new LinearLayout.LayoutParams(dp(3), dp(34));
                llp.gravity = Gravity.CENTER_HORIZONTAL;
                llp.setMargins(0, dp(4), 0, dp(4));
                rail.addView(line, llp);
            }
            row.addView(rail, new LinearLayout.LayoutParams(dp(44), -2));
            LinearLayout texts = new LinearLayout(this);
            texts.setOrientation(LinearLayout.VERTICAL);
            texts.setPadding(dp(12), dp(2), 0, dp(14));
            texts.addView(bold(phases[i][1], 16, TEXT));
            texts.addView(txt(phases[i][2], 12.5f, MUTED));
            row.addView(texts, new LinearLayout.LayoutParams(0, -2, 1));
            c.addView(row);
        }
        return c;
    }
    private void animatePage(LinearLayout p) {
        for (int i = 0; i < p.getChildCount(); i++) {
            View v = p.getChildAt(i);
            v.setAlpha(0f);
            v.setTranslationY(dp(26));
            v.animate().alpha(1f).translationY(0f)
                    .setStartDelay(Math.min(i * 30L, 240L))
                    .setDuration(320)
                    .setInterpolator(new DecelerateInterpolator())
                    .start();
        }
    }
    // Animated candlestick + rising line art (decorative, education brand feel)
    private class ChartView extends View {
        private float progress = 0f;
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        ChartView(android.content.Context ctx) {
            super(ctx);
            ValueAnimator a = ValueAnimator.ofFloat(0f, 1f);
            a.setDuration(1600);
            a.setInterpolator(new DecelerateInterpolator());
            a.addUpdateListener(an -> { progress = (float) an.getAnimatedValue(); invalidate(); });
            post(a::start);
        }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth(), h = getHeight();
            if (w <= 0 || h <= 0) return;
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(1f);
            paint.setColor(Color.argb(36, 250, 204, 21));
            for (int i = 1; i < 4; i++) canvas.drawLine(0, h * i / 4f, w, h * i / 4f, paint);
            float[] closes = {0.78f,0.72f,0.76f,0.62f,0.66f,0.52f,0.56f,0.42f,0.46f,0.32f,0.36f,0.22f};
            int n = closes.length;
            float step = w / n;
            int shown = Math.max(1, (int) Math.ceil(n * progress));
            Path line = new Path();
            for (int i = 0; i < shown; i++) {
                float cx = step * i + step / 2f;
                float closeY = h * closes[i];
                float openY = h * Math.min(0.92f, closes[i] + (i % 2 == 0 ? 0.10f : -0.07f));
                boolean up = closeY < openY;
                int col = up ? GREEN : RED;
                paint.setStyle(Paint.Style.STROKE);
                paint.setStrokeWidth(dp(2));
                paint.setColor(Color.argb(190, Color.red(col), Color.green(col), Color.blue(col)));
                canvas.drawLine(cx, Math.min(openY, closeY) - dp(9), cx, Math.max(openY, closeY) + dp(9), paint);
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(Color.argb(215, Color.red(col), Color.green(col), Color.blue(col)));
                float bw = Math.min(dp(13), step * 0.42f);
                canvas.drawRoundRect(new RectF(cx - bw/2, Math.min(openY, closeY), cx + bw/2, Math.max(openY, closeY)), dp(3), dp(3), paint);
                if (i == 0) line.moveTo(cx, closeY); else line.lineTo(cx, closeY);
            }
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeJoin(Paint.Join.ROUND);
            paint.setColor(Color.argb(70, 250, 204, 21));
            paint.setStrokeWidth(dp(7));
            canvas.drawPath(line, paint);
            paint.setColor(Color.argb(235, 250, 204, 21));
            paint.setStrokeWidth(dp(3));
            canvas.drawPath(line, paint);
        }
    }
    // Soft gold glow orbs behind the header
    private class GlowView extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        GlowView(android.content.Context ctx) { super(ctx); }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth();
            paint.setStyle(Paint.Style.FILL);
            for (int i = 5; i >= 1; i--) {
                paint.setColor(Color.argb(darkMode?7:16, 245, 176, 11));
                canvas.drawCircle(w * 0.88f, dp(30), dp(46) * i, paint);
                paint.setColor(Color.argb(darkMode?5:12, 37, 99, 235));
                canvas.drawCircle(w * 0.06f, dp(150), dp(38) * i, paint);
            }
        }
    }
    private LinearLayout gradientCard() {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(dp(20), dp(20), dp(20), dp(20));
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.rgb(30, 58, 138), NAVY, Color.rgb(76, 29, 149)});
        g.setCornerRadius(dp(24));
        c.setBackground(g);
        c.setElevation(dp(8));
        return c;
    }
    private LinearLayout dialogBox() {
        LinearLayout b = new LinearLayout(this);
        b.setOrientation(LinearLayout.VERTICAL);
        b.setPadding(dp(22), dp(14), dp(22), dp(26));
        GradientDrawable g = new GradientDrawable();
        g.setColor(CARD);
        g.setCornerRadii(new float[]{dp(28), dp(28), dp(28), dp(28), 0, 0, 0, 0});
        g.setStroke(dp(1), STROKE);
        b.setBackground(g);
        View handle = new View(this);
        handle.setBackground(round(STROKE, 3));
        LinearLayout.LayoutParams hp = new LinearLayout.LayoutParams(dp(44), dp(5));
        hp.gravity = Gravity.CENTER_HORIZONTAL;
        hp.setMargins(0, 0, 0, dp(16));
        b.addView(handle, hp);
        return b;
    }
    private PopupWindow sheet(View v) {
        PopupWindow pw = new PopupWindow(v, -1, -2, true);
        pw.setBackgroundDrawable(round(Color.TRANSPARENT, 0));
        pw.setElevation(dp(24));
        pw.setAnimationStyle(android.R.style.Animation_Dialog);
        return pw;
    }
    private TextView txt(String t, float size, int color) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextSize(size * fontScale);
        v.setTextColor(color);
        return v;
    }
    private TextView bold(String t, float size, int color) {
        TextView v = txt(t, size, color);
        v.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        v.setLineSpacing(dp(2), 1f);
        return v;
    }
    private TextView eyebrow(String t) {
        TextView v = bold(t, 11, GOLD_D);
        v.setLetterSpacing(0.14f);
        v.setPadding(0, 0, 0, dp(6));
        return v;
    }
    private TextView chip(String t, int fg, int bg) {
        TextView v = bold(t, 10, fg);
        v.setLetterSpacing(0.08f);
        v.setPadding(dp(10), dp(5), dp(10), dp(5));
        v.setBackground(round(bg, 20));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.gravity = Gravity.START;
        v.setLayoutParams(lp);
        return v;
    }
    private View sectionHead(String title, String action, Runnable click) {
        LinearLayout row = hRow();
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(bold(title, 19, TEXT), new LinearLayout.LayoutParams(0, -2, 1));
        if (action != null) {
            TextView a = bold(action + "  →", 13, GOLD_D);
            a.setPadding(dp(8), dp(6), 0, dp(6));
            a.setOnClickListener(v -> click.run());
            row.addView(a);
        }
        return row;
    }
    private View divider() {
        View v = new View(this);
        v.setBackgroundColor(STROKE);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(1));
        lp.setMargins(0, dp(8), 0, dp(8));
        v.setLayoutParams(lp);
        return v;
    }
    private Button primaryBtn(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(15);
        b.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        b.setTextColor(Color.WHITE);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.rgb(37, 64, 145), NAVY});
        g.setCornerRadius(dp(14));
        b.setBackground(g);
        b.setMinHeight(0);
        b.setPadding(dp(16), 0, dp(16), 0);
        b.setElevation(dp(4));
        return b;
    }
    private Button secondaryBtn(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(14);
        b.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        b.setTextColor(TEXT);
        b.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        b.setBackground(roundStroke(CARD, 14, STROKE));
        b.setMinHeight(0);
        b.setPadding(dp(16), 0, dp(16), 0);
        return b;
    }
    private Button ghostBtn(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(14);
        b.setTextColor(MUTED);
        b.setBackground(round(Color.TRANSPARENT, 16));
        b.setMinHeight(0);
        return b;
    }
    private Button dangerBtn(String text) {
        Button b = secondaryBtn(text);
        b.setGravity(Gravity.CENTER);
        b.setTextColor(RED);
        return b;
    }
    private TextView fieldLabel(String t) {
        TextView v = bold(t, 13, TEXT);
        v.setPadding(dp(2), 0, 0, dp(8));
        return v;
    }
    private EditText input(String hint) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setHintTextColor(MUTED);
        e.setTextColor(TEXT);
        e.setTextSize(15);
        e.setSingleLine(true);
        e.setPadding(dp(16), 0, dp(16), 0);
        e.setBackground(roundStroke(CARD, 14, STROKE));
        return e;
    }
    private ImageView roundedImage(int res, int heightDp) {
        ImageView img = new ImageView(this);
        img.setImageResource(res);
        img.setScaleType(ImageView.ScaleType.CENTER_CROP);
        final int radius = dp(16);
        img.setClipToOutline(true);
        img.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), radius);
            }
        });
        return img;
    }
    private GradientDrawable round(int color, int radiusDp) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(radiusDp));
        return g;
    }
    private GradientDrawable roundStroke(int color, int radiusDp, int stroke) {
        GradientDrawable g = round(color, radiusDp);
        g.setStroke(dp(1), stroke);
        return g;
    }
    private GradientDrawable oval(int color) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(color);
        return g;
    }
    private View space(int h) {
        Space s = new Space(this);
        s.setLayoutParams(new LinearLayout.LayoutParams(1, dp(h)));
        return s;
    }

    // ---------- Small utilities ----------
    private int dp(int x) { return (int) (x * getResources().getDisplayMetrics().density + 0.5f); }
    private void run(Runnable r) { executor.execute(r); }
    private void runUi(Runnable r) { runOnUiThread(r); }
    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_SHORT).show(); }
    private void message(String t, String m) {
        new AlertDialog.Builder(this).setTitle(t)
                .setMessage(m == null ? "" : m)
                .setPositiveButton("OK", null).show();
    }
    private String displayName() {
        String n = api.getDisplayName();
        if (n == null || n.trim().isEmpty()) {
            String e = api.getEmail();
            n = (e != null && e.contains("@")) ? e.substring(0, e.indexOf('@')) : "Student";
        }
        return n.trim();
    }
    private String firstName() {
        String n = displayName();
        int sp = n.indexOf(' ');
        return sp > 0 ? n.substring(0, sp) : n;
    }
    private String initials(String n) {
        if (n == null || n.trim().isEmpty()) return "S";
        String[] parts = n.trim().split("\\s+");
        if (parts.length == 1) return parts[0].substring(0, 1).toUpperCase();
        return (parts[0].substring(0, 1) + parts[parts.length - 1].substring(0, 1)).toUpperCase();
    }
    private String safe(String v, String fallback) { return v == null || v.isEmpty() ? fallback : v; }
    private String inr(int v) {
        if (v >= 1000) return (v / 1000) + "," + String.format("%03d", v % 1000);
        return String.valueOf(v);
    }
    private void openUrl(String u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); }
        catch (Exception e) { message("Link nahi khula", u); }
    }
    private void openSocial(String s) {
        if ("Instagram".equals(s)) openUrl("https://www.instagram.com/stockscorcher2027/");
        else if ("YouTube".equals(s)) openUrl("https://youtube.com/@stockscorcherofficial");
        else openUrl("https://t.me/stockscorcher");
    }
    private void shareApp() {
        shareText(t("Stock market seekhna hai? Stock Scorcher app try karo — free Day 1-3 classes ke saath, Hindi me. Koi tip nahi, sirf education: ",
                    "Want to learn the stock market? Try the Stock Scorcher app — free Day 1-3 classes, in Hindi. No tips, education only: ") + SITE);
    }
    private void shareText(String text) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_SUBJECT, "Stock Scorcher");
        i.putExtra(Intent.EXTRA_TEXT, text);
        try { startActivity(Intent.createChooser(i, t("Stock Scorcher share karo", "Share Stock Scorcher"))); }
        catch (Exception e) { toast(t("Share nahi hua", "Could not share")); }
    }

    // ---------- Roz Learning Reminder (local notification) ----------
    private String reminderStatusText() {
        if (!prefs().getBoolean("reminder_enabled", false)) return "Band hai — dabao, roz yaad dilayenge";
        return "Roz " + reminderTimeText() + " par yaad dilayenge";
    }
    private String reminderTimeText() {
        int h = prefs().getInt("reminder_hour", 19), m = prefs().getInt("reminder_minute", 0);
        int h12 = h % 12 == 0 ? 12 : h % 12;
        return h12 + ":" + String.format(Locale.ENGLISH, "%02d", m) + (h < 12 ? " AM" : " PM");
    }
    private View reminderCard() {
        LinearLayout c = card();
        c.addView(bold("🔔 Roz Learning Reminder", 17, TEXT)); c.addView(space(4));
        c.addView(txt(prefs().getBoolean("reminder_enabled", false)
                ? "On hai — roz " + reminderTimeText() + " par notification aayega: aaj ka lesson seekho."
                : "On karo, roz ek notification aayega taaki seekhne ki aadat na toote.", 13, MUTED));
        c.addView(space(12));
        Button toggle = primaryBtn(prefs().getBoolean("reminder_enabled", false) ? "Reminder Band Karo" : "Reminder On Karo");
        toggle.setOnClickListener(v -> toggleReminder());
        c.addView(toggle, new LinearLayout.LayoutParams(-1, dp(50))); c.addView(space(8));
        Button time = secondaryBtn("Samay Badlo — abhi " + reminderTimeText()); time.setGravity(Gravity.CENTER);
        time.setOnClickListener(v -> pickReminderTime());
        c.addView(time, new LinearLayout.LayoutParams(-1, dp(48)));
        return c;
    }
    private void toggleReminder() {
        boolean on = !prefs().getBoolean("reminder_enabled", false);
        prefs().edit().putBoolean("reminder_enabled", on).apply();
        if (on) {
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 4201);
            }
            scheduleReminder(this);
            toast("🔔 Reminder on — roz " + reminderTimeText() + " par yaad dilayenge");
        } else {
            cancelReminder(this);
            toast("Reminder band ho gaya");
        }
        navigate(currentScreen.isEmpty() ? "Profile" : currentScreen, false);
    }
    private void pickReminderTime() {
        int h = prefs().getInt("reminder_hour", 19), m = prefs().getInt("reminder_minute", 0);
        new TimePickerDialog(this, (view, hour, minute) -> {
            prefs().edit().putInt("reminder_hour", hour).putInt("reminder_minute", minute)
                    .putBoolean("reminder_enabled", true).apply();
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 4201);
            }
            scheduleReminder(this);
            toast("🔔 Roz " + reminderTimeText() + " par reminder aayega");
            navigate(currentScreen.isEmpty() ? "Settings" : currentScreen, false);
        }, h, m, false).show();
    }
    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 4201 && (grantResults.length == 0 || grantResults[0] != PackageManager.PERMISSION_GRANTED))
            toast("Notification permission nahi mili — phone Settings se allow karo");
    }
    private static PendingIntent reminderPendingIntent(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.setAction("com.stockscorcher.app.DAILY_REMINDER");
        return PendingIntent.getBroadcast(ctx, 7001, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private static void scheduleReminder(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences("learning", Context.MODE_PRIVATE);
            int h = sp.getInt("reminder_hour", 19), m = sp.getInt("reminder_minute", 0);
            Calendar cal = Calendar.getInstance();
            cal.set(Calendar.HOUR_OF_DAY, h); cal.set(Calendar.MINUTE, m);
            cal.set(Calendar.SECOND, 0); cal.set(Calendar.MILLISECOND, 0);
            if (cal.getTimeInMillis() <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_YEAR, 1);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(),
                    AlarmManager.INTERVAL_DAY, reminderPendingIntent(ctx));
        } catch (Exception ignored) { }
    }
    private static void cancelReminder(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.cancel(reminderPendingIntent(ctx));
        } catch (Exception ignored) { }
    }
    /** Daily reminder receiver — app band ho tab bhi notification deta hai. */
    public static class ReminderReceiver extends BroadcastReceiver {
        @Override public void onReceive(Context ctx, Intent intent) {
            SharedPreferences sp = ctx.getSharedPreferences("learning", Context.MODE_PRIVATE);
            if (!sp.getBoolean("reminder_enabled", false)) return;
            if (intent != null && Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
                scheduleReminder(ctx);
                return;
            }
            java.util.Set<String> done = sp.getStringSet("completed_days", new java.util.HashSet<>());
            int next = 21;
            for (int i = 1; i <= 21; i++) if (done == null || !done.contains(String.valueOf(i))) { next = i; break; }
            boolean complete = done != null && done.size() >= 21;
            String title = complete ? "🏆 Course complete hai!" : "📚 Aaj ka lesson baki hai";
            String text = complete
                    ? "21 lessons pure! Apna certificate dekho aur revision quiz khelo."
                    : "Day " + next + " — " + LESSONS[next - 1][0] + ". Sirf kuch minute, aadat mat todo!";
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel("daily_learning",
                        "Roz Learning Reminder", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Roz seekhne ki yaad dilane wala notification");
                nm.createNotificationChannel(ch);
            }
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, 7002, open,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, "daily_learning")
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title)
                    .setContentText(text)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                    .setContentIntent(pi)
                    .setAutoCancel(true);
            try { nm.notify(7003, b.build()); } catch (Exception ignored) { }
        }
    }

    // ---------- Certificate (21 lessons complete) ----------
    private String certDateText() {
        long d = prefs().getLong("cert_date", 0);
        if (d == 0) d = System.currentTimeMillis();
        return new SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(new java.util.Date(d));
    }
    private void showCertificate() {
        shell("Profile"); tab = "Certificate";
        LinearLayout p = page();
        int done = completedDays().size();
        p.addView(eyebrow("STOCK SCORCHER CERTIFICATE"));
        p.addView(bold("Mera Certificate", 28, TEXT)); p.addView(space(16));
        if (done < 21) {
            LinearLayout c = card();
            TextView lock = bold("🔒", 44, GOLD); lock.setGravity(Gravity.CENTER); c.addView(lock); c.addView(space(10));
            TextView t = bold("Certificate abhi band hai", 19, TEXT); t.setGravity(Gravity.CENTER); c.addView(t); c.addView(space(6));
            TextView sub = txt(done + " / 21 lessons complete. Saare 21 lessons pure karo, certificate yahin khulega — share bhi kar sakoge.",
                    13.5f, MUTED);
            sub.setGravity(Gravity.CENTER); c.addView(sub); c.addView(space(14));
            c.addView(progressBar(done * 100 / 21)); c.addView(space(14));
            Button go = primaryBtn("Seekhna Continue Karo  →");
            go.setOnClickListener(v -> showMyLearning());
            c.addView(go, new LinearLayout.LayoutParams(-1, dp(52)));
            p.addView(c);
        } else {
            if (prefs().getLong("cert_date", 0) == 0)
                prefs().edit().putLong("cert_date", System.currentTimeMillis()).apply();
            LinearLayout cert = card();
            cert.setPadding(dp(24), dp(28), dp(24), dp(24));
            cert.setBackground(glassBg(24, darkMode ? Color.rgb(18,24,42) : Color.WHITE, GOLD));
            cert.setElevation(dp(8));
            ImageView logo = new ImageView(this);
            logo.setImageResource(R.drawable.stock_scorcher_logo);
            logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
            LinearLayout logoRow = hRow(); logoRow.setGravity(Gravity.CENTER);
            logoRow.addView(logo, new LinearLayout.LayoutParams(dp(76), dp(76)));
            cert.addView(logoRow); cert.addView(space(10));
            TextView brand = bold("STOCK SCORCHER", 15, GOLD_D); brand.setGravity(Gravity.CENTER); cert.addView(brand);
            TextView title = bold("Certificate of Completion", 24, TEXT); title.setGravity(Gravity.CENTER);
            cert.addView(space(6)); cert.addView(title); cert.addView(space(14));
            TextView pre = txt("Ye certificate garv se diya jata hai", 13, MUTED);
            pre.setGravity(Gravity.CENTER); cert.addView(pre); cert.addView(space(6));
            TextView name = bold(displayName(), 28, TEXT); name.setGravity(Gravity.CENTER); cert.addView(name);
            cert.addView(space(10));
            TextView body = txt("ne Stock Scorcher ka 21-Day Stock Market Education course "
                    + "safaltapurvak pura kiya — basics, chart, risk management aur discipline ke saath.",
                    13.5f, MUTED);
            body.setGravity(Gravity.CENTER); body.setLineSpacing(dp(4), 1f); cert.addView(body);
            cert.addView(space(18));
            LinearLayout meta = hRow();
            LinearLayout left = new LinearLayout(this); left.setOrientation(LinearLayout.VERTICAL);
            left.addView(txt("Tarikh", 11, MUTED)); left.addView(bold(certDateText(), 14, TEXT));
            LinearLayout right = new LinearLayout(this); right.setOrientation(LinearLayout.VERTICAL);
            right.setGravity(Gravity.END);
            TextView sig = bold("Aman Lohar", 16, GOLD_D); sig.setGravity(Gravity.END); right.addView(sig);
            TextView sigSub = txt("Founder, Stock Scorcher", 11, MUTED); sigSub.setGravity(Gravity.END); right.addView(sigSub);
            meta.addView(left, new LinearLayout.LayoutParams(0, -2, 1));
            meta.addView(right, new LinearLayout.LayoutParams(0, -2, 1));
            cert.addView(meta); cert.addView(space(14));
            TextView note = txt("Educational course completion certificate. Ye koi financial advice ya return ki guarantee nahi hai.",
                    10.5f, MUTED);
            note.setGravity(Gravity.CENTER); cert.addView(note);
            p.addView(cert); p.addView(space(18));
            Button share = primaryBtn("⤴ Certificate Share Karo");
            share.setOnClickListener(v -> shareCertificate());
            p.addView(share, new LinearLayout.LayoutParams(-1, dp(54))); p.addView(space(10));
            Button quiz = secondaryBtn("Revision Quiz Khelo"); quiz.setGravity(Gravity.CENTER);
            quiz.setOnClickListener(v -> navigate("Quiz", true));
            p.addView(quiz, new LinearLayout.LayoutParams(-1, dp(50)));
        }
        content.addView(scroll(p)); animatePage(p);
    }
    private Bitmap certificateBitmap() {
        int W = 1200, H = 850;
        Bitmap bmp = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.WHITE); cv.drawRect(0, 0, W, H, paint);
        paint.setColor(NAVY); cv.drawRect(0, 0, W, 18, paint); cv.drawRect(0, H - 18, W, H, paint);
        paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(6); paint.setColor(GOLD);
        cv.drawRect(36, 36, W - 36, H - 36, paint);
        paint.setStrokeWidth(2); cv.drawRect(52, 52, W - 52, H - 52, paint);
        paint.setStyle(Paint.Style.FILL); paint.setTextAlign(Paint.Align.CENTER);
        try {
            Bitmap logo = BitmapFactory.decodeResource(getResources(), R.drawable.stock_scorcher_logo);
            if (logo != null) cv.drawBitmap(logo, null, new RectF(W / 2f - 70, 70, W / 2f + 70, 210), paint);
        } catch (Exception ignored) { }
        paint.setColor(GOLD_D); paint.setTypeface(Typeface.DEFAULT_BOLD); paint.setTextSize(34);
        cv.drawText("STOCK SCORCHER", W / 2f, 262, paint);
        paint.setColor(NAVY); paint.setTextSize(56);
        cv.drawText("Certificate of Completion", W / 2f, 332, paint);
        paint.setColor(Color.rgb(100,116,139)); paint.setTypeface(Typeface.DEFAULT); paint.setTextSize(28);
        cv.drawText("Ye certificate garv se diya jata hai", W / 2f, 392, paint);
        paint.setColor(NAVY); paint.setTypeface(Typeface.DEFAULT_BOLD); paint.setTextSize(64);
        String name = displayName();
        while (paint.measureText(name) > W - 220 && paint.getTextSize() > 30) paint.setTextSize(paint.getTextSize() - 4);
        cv.drawText(name, W / 2f, 472, paint);
        paint.setColor(Color.rgb(71,85,105)); paint.setTypeface(Typeface.DEFAULT); paint.setTextSize(29);
        cv.drawText("ne Stock Scorcher ka 21-Day Stock Market Education course", W / 2f, 536, paint);
        cv.drawText("safaltapurvak pura kiya — basics, chart, risk aur discipline.", W / 2f, 580, paint);
        paint.setTextAlign(Paint.Align.LEFT); paint.setColor(Color.rgb(100,116,139)); paint.setTextSize(24);
        cv.drawText("Tarikh", 110, 700, paint);
        paint.setColor(NAVY); paint.setTypeface(Typeface.DEFAULT_BOLD); paint.setTextSize(30);
        cv.drawText(certDateText(), 110, 742, paint);
        paint.setTextAlign(Paint.Align.RIGHT); paint.setColor(GOLD_D); paint.setTextSize(36);
        cv.drawText("Aman Lohar", W - 110, 700, paint);
        paint.setColor(Color.rgb(100,116,139)); paint.setTypeface(Typeface.DEFAULT); paint.setTextSize(24);
        cv.drawText("Founder, Stock Scorcher", W - 110, 742, paint);
        return bmp;
    }
    private void shareCertificate() {
        String text = "🏆 Maine Stock Scorcher ka 21-Day Stock Market Education course pura kiya! "
                + "Seekhna shuru karo — free Day 1-3 classes: " + SITE;
        if (Build.VERSION.SDK_INT < 29) { shareText(text); return; }
        run(() -> {
            try {
                Bitmap bmp = certificateBitmap();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, "stock-scorcher-certificate.png");
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/StockScorcher");
                Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) throw new Exception("no uri");
                java.io.OutputStream out = getContentResolver().openOutputStream(uri);
                bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                if (out != null) out.close();
                runUi(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("image/png");
                    i.putExtra(Intent.EXTRA_STREAM, uri);
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "Certificate Share Karo"));
                });
            } catch (Exception e) {
                runUi(() -> shareText(text));
            }
        });
    }
}
