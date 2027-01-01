package com.stockscorcher.app;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.text.Editable;
import android.text.TextWatcher;
import android.animation.ValueAnimator;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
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
import android.widget.ScrollView;
import android.widget.Space;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.appcompat.app.AppCompatActivity;

import com.razorpay.Checkout;
import com.razorpay.PaymentData;
import com.razorpay.PaymentResultWithDataListener;

import org.json.JSONObject;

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

    // ---------- Design system ----------
    private static final int BG       = Color.rgb(7, 9, 15);
    private static final int CARD     = Color.rgb(17, 20, 29);
    private static final int CARD_2   = Color.rgb(23, 27, 39);
    private static final int STROKE   = Color.rgb(38, 43, 58);
    private static final int TEXT     = Color.rgb(245, 246, 250);
    private static final int MUTED    = Color.rgb(154, 161, 178);
    private static final int GOLD     = Color.rgb(250, 204, 21);
    private static final int GOLD_D   = Color.rgb(217, 160, 8);
    private static final int GREEN    = Color.rgb(52, 211, 153);
    private static final int RED      = Color.rgb(248, 113, 113);
    private static final int NAV_BG   = Color.rgb(13, 16, 24);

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
    private String selectedCategory = "Sab";
    private String searchQuery = "";
    private boolean authSignup = false;
    private long lastBack = 0L;

    private String pendingType, pendingId, pendingName;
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
        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);
        api = new ApiClient(this);
        Checkout.preload(getApplicationContext());
        showSplash();
    }

    @Override public void onBackPressed() {
        if (!api.isLoggedIn()) { super.onBackPressed(); return; }
        if (!"Home".equals(tab)) { showTab("Home"); return; }
        long now = System.currentTimeMillis();
        if (now - lastBack < 1800L) super.onBackPressed();
        else { lastBack = now; Toast.makeText(this, "Band karne ke liye phir back dabao", Toast.LENGTH_SHORT).show(); }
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
        TextView avatar = txt(initials(displayName()), 14, Color.BLACK);
        avatar.setGravity(Gravity.CENTER);
        avatar.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        avatar.setBackground(ringOval());
        avatar.setElevation(dp(8));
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
        nav.setBackground(glassBg(28, Color.argb(235,13,16,24), Color.rgb(92,76,20)));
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
            TextView tx = txt(label, 10.5f, sel ? Color.BLACK : MUTED);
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

    private void showTab(String name) {
        if ("Courses".equals(name)) showCourses();
        else if ("Free".equals(name)) showFree();
        else if ("Profile".equals(name)) showProfile();
        else showHome();
    }

    // ---------- HOME ----------
private void showHome() {
        shell("Home");
        LinearLayout p = page();
        LinearLayout greet = hRow(); greet.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout gt = new LinearLayout(this); gt.setOrientation(LinearLayout.VERTICAL);
        gt.addView(eyebrow("NAMASTE 🙏  •  SEEKHNA SHURU KARO"));
        gt.addView(bold("Hello, " + firstName(), 27, TEXT));
        greet.addView(gt, new LinearLayout.LayoutParams(0,-2,1));
        greet.addView(streakChip());
        p.addView(greet);
        p.addView(space(14));
        p.addView(searchBar());
        p.addView(space(14));
        p.addView(categoryChips());
        p.addView(space(18));
        p.addView(continueLearningCard());
        p.addView(space(22));
        p.addView(sectionHead("My Learning", "Sab dekho", this::showMyLearning));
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
        hero.addView(bold("Stock Market\nshuru se seekho", 30, TEXT)); hero.addView(space(8));
        hero.addView(txt("3 din ki free classes — basics, chart aur risk, asaan Hindi me. Koi tip nahi, sirf education.",13.5f,Color.rgb(215,219,232)));
        hero.addView(space(16));
        Button heroBtn = primaryBtn("Free Classes Shuru Karo  →"); heroBtn.setOnClickListener(v->showTab("Free"));
        hero.addView(heroBtn,new LinearLayout.LayoutParams(-1,dp(54)));
        heroWrap.addView(hero,new FrameLayout.LayoutParams(-1,-2));
        ChartView chart=new ChartView(this); chart.setAlpha(0.32f);
        FrameLayout.LayoutParams chartLp=new FrameLayout.LayoutParams(-1,dp(140),Gravity.BOTTOM);
        chartLp.setMargins(dp(6),0,dp(6),dp(64)); heroWrap.addView(chart,chartLp);
        p.addView(heroWrap); p.addView(space(14)); p.addView(statsRow()); p.addView(space(22));
        p.addView(sectionHead("Popular Courses", "Sab dekho", ()->showTab("Courses"))); p.addView(space(10));
        for (Course c: courses) { p.addView(courseCard(c,false)); p.addView(space(14)); }
        p.addView(space(8)); p.addView(instructorCard()); p.addView(space(20));
        p.addView(dailyLessonCard()); p.addView(space(22));
        p.addView(sectionHead("Tumhara Learning Path", null, null)); p.addView(space(10)); p.addView(learningPath()); p.addView(space(22));
        LinearLayout row1=hRow();
        row1.addView(quickCard("✎","Revision Quiz","Har Day ke baad",()->openUrl(DASH_URL)),halfLp(false));
        row1.addView(quickCard("☰","Blog","Roz ke articles",this::showBlog),halfLp(true));
        p.addView(row1); p.addView(space(18));
        TextView foot=txt("Educational content only, not financial advice.\nNo tips • No return promises",11,MUTED);
        foot.setGravity(Gravity.CENTER); foot.setLineSpacing(dp(3),1f); p.addView(foot);
        content.addView(scroll(p)); animatePage(p);
    }

    private View searchBar() {
        LinearLayout row=hRow(); row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(6),dp(6),dp(6),dp(6)); row.setBackground(roundStroke(CARD,20,STROKE)); row.setElevation(dp(6));
        TextView icon=txt("⌕",22,GOLD); icon.setGravity(Gravity.CENTER); row.addView(icon,new LinearLayout.LayoutParams(dp(42),dp(46)));
        EditText q=input("Course, topic ya Day search karo…"); q.setText(searchQuery); q.setBackground(round(Color.TRANSPARENT,14));
        row.addView(q,new LinearLayout.LayoutParams(0,dp(46),1));
        Button go=primaryBtn("Search"); row.addView(go,new LinearLayout.LayoutParams(dp(86),dp(46)));
        go.setOnClickListener(v->{ searchQuery=q.getText().toString().trim(); showTab("Courses"); });
        return row;
    }
    private View categoryChips() {
        String[] cats={"Sab","Free","Basics","Chart","Risk","Notes","Mentorship"};
        HorizontalScrollView hs=new HorizontalScrollView(this); hs.setHorizontalScrollBarEnabled(false); hs.setClipToPadding(false);
        LinearLayout row=new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL); row.setPadding(0,dp(2),dp(16),dp(6));
        for(String cat:cats){
            boolean sel=cat.equals(selectedCategory);
            TextView c=bold(cat,13,sel?Color.BLACK:TEXT); c.setGravity(Gravity.CENTER);
            c.setPadding(dp(16),dp(10),dp(16),dp(10)); c.setBackground(sel?goldGradient(22):roundStroke(CARD_2,22,STROKE));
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
        c.setPadding(dp(14),dp(8),dp(14),dp(8)); c.setBackground(glassBg(18,Color.argb(230,36,28,10),GOLD_D));
        TextView v=bold("🔥 "+updateStreak()+" din",15,GOLD); v.setGravity(Gravity.CENTER);
        TextView l=txt("learning streak",10,MUTED); l.setGravity(Gravity.CENTER); c.addView(v); c.addView(l); return c;
    }
    private java.util.Set<String> completedDays(){ return new java.util.HashSet<>(prefs().getStringSet("completed_days",new java.util.HashSet<>())); }
    private int nextDay(){ java.util.Set<String> done=completedDays(); for(int i=1;i<=21;i++) if(!done.contains(String.valueOf(i))) return i; return 21; }
    private View progressBar(int percent){
        FrameLayout track=new FrameLayout(this); track.setBackground(round(CARD_2,10));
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
        TextView streak=txt("🔥 "+updateStreak()+" din streak",12,GOLD); streak.setGravity(Gravity.END);
        top.addView(streak,new LinearLayout.LayoutParams(0,-2,1)); c.addView(top); c.addView(space(12));
        c.addView(bold("Day "+nd+" — "+LESSONS[nd-1][0],20,TEXT)); c.addView(space(4));
        c.addView(txt(LESSONS[nd-1][1]+"  •  Stock Scorcher Masterclass",13,MUTED)); c.addView(space(14));
        c.addView(progressBar(pct)); c.addView(space(8));
        LinearLayout meta=hRow(); meta.addView(txt(done+" / 21 lessons complete",12,MUTED),new LinearLayout.LayoutParams(0,-2,1));
        TextView pc=bold(pct+"%",13,GOLD); pc.setGravity(Gravity.END); meta.addView(pc); c.addView(meta); c.addView(space(14));
        Button b=primaryBtn(done==0?"Seekhna Shuru Karo  →":"Wahi se Continue Karo  →");
        b.setOnClickListener(v->showMyLearning()); c.addView(b,new LinearLayout.LayoutParams(-1,dp(52))); return c;
    }
    private View freeCourseCard(){
        LinearLayout c=card(); c.setPadding(dp(12),dp(12),dp(12),dp(16)); c.setBackground(glassBg(24,Color.argb(245,24,22,16),GOLD_D));
        FrameLayout wrap=new FrameLayout(this);
        wrap.addView(roundedImage(R.drawable.thumb_masterclass,150),new FrameLayout.LayoutParams(-1,dp(150)));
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
    private void showMyLearning(){
        shell("Courses"); tab="My Learning"; LinearLayout p=page();
        p.addView(eyebrow("MY LEARNING")); p.addView(bold("Meri Seekh",28,TEXT));
        p.addView(txt("Day 1 se Day 21 tak — ek ek lesson complete karo, progress yahi dikhega.",14,MUTED)); p.addView(space(14));
        p.addView(continueLearningCard()); p.addView(space(18));
        p.addView(sectionHead("21-Day Curriculum",null,null)); p.addView(space(10));
        java.util.Set<String> done=completedDays();
        for(int i=1;i<=21;i++){
            final int day=i; boolean isDone=done.contains(String.valueOf(i)); boolean isNext=i==nextDay();
            LinearLayout c=card(); c.setPadding(dp(16),dp(14),dp(16),dp(14));
            if(isNext) c.setBackground(glassBg(24,Color.argb(245,24,22,16),GOLD_D));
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
            toggle.setOnClickListener(v->{ java.util.Set<String> d=completedDays(); if(d.contains(String.valueOf(day)))d.remove(String.valueOf(day)); else d.add(String.valueOf(day));
                prefs().edit().putStringSet("completed_days",d).apply(); showMyLearning(); });
            c.addView(toggle,new LinearLayout.LayoutParams(-1,dp(44)));
            c.setOnClickListener(v->openUrl(day<=3?FREE_URL:DASH_URL));
            p.addView(c); p.addView(space(10));
        }
        Button open=primaryBtn("Learning Area Kholo  →"); open.setOnClickListener(v->openUrl(DASH_URL));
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
        if (heroCourse) card.setBackground(glassBg(24, Color.argb(245,24,22,16), GOLD_D));
        card.setElevation(dp(heroCourse ? 14 : 8));
        card.setPadding(dp(12), dp(12), dp(12), dp(16));
        FrameLayout imgWrap = new FrameLayout(this);
        ImageView img = roundedImage(c.image, compact ? 150 : 205);
        imgWrap.addView(img, new FrameLayout.LayoutParams(-1, dp(compact ? 150 : 205)));
        TextView overlayChip = chip(heroCourse ? "★ " + c.badge : c.badge, Color.BLACK, GOLD);
        FrameLayout.LayoutParams ocLp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        ocLp.setMargins(dp(12), dp(12), 0, 0);
        imgWrap.addView(overlayChip, ocLp);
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
        card.addView(roundedImage(plan.image, 130), new LinearLayout.LayoutParams(-1, dp(130)));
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
        hero.addView(bold("Pehle seekho,\nphir faisla karo", 27, TEXT));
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
                "1  •  Neeche button se free classes page kholo",
                "2  •  Wahi email se login karke request bhejo",
                "3  •  Approval ke baad Day 1-3 videos khul jayengi"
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
        Button open = primaryBtn("Free Classes Kholo  →");
        open.setOnClickListener(v -> openUrl(FREE_URL));
        p.addView(open, new LinearLayout.LayoutParams(-1, dp(54)));
        p.addView(space(10));
        Button form = secondaryBtn("Form Bharo — WhatsApp par Access");
        form.setGravity(Gravity.CENTER);
        form.setOnClickListener(v -> openUrl(FORM_URL));
        p.addView(form, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(space(20));

        LinearLayout row = hRow();
        row.addView(quickCard("✎", "Revision Quiz", "Seekha hua test karo", () -> openUrl(DASH_URL)), halfLp(false));
        row.addView(quickCard("▤", "Beginner Notes", "7 din ke notes", () -> openUrl(DASH_URL)), halfLp(true));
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
        TextView avatar = bold(initials(displayName()), 24, Color.BLACK);
        avatar.setGravity(Gravity.CENTER);
        avatar.setBackground(ringOval());
        avatar.setElevation(dp(10));
        row.addView(avatar, new LinearLayout.LayoutParams(dp(70), dp(70)));
        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding(dp(16), 0, 0, 0);
        texts.addView(bold(displayName(), 21, TEXT));
        texts.addView(txt(api.getEmail(), 13, MUTED));
        texts.addView(space(6));
        texts.addView(chip("STOCK SCORCHER STUDENT", GOLD, CARD_2));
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

        p.addView(menuRow("✎", "Edit Profile", "Naam badlo", this::editProfile));
        p.addView(menuRow("▦", "My Learning", "Day 1-21 progress dekho", this::showMyLearning));
        p.addView(menuRow("▶", "Free Classes", "Day 1-3 free", () -> showTab("Free")));
        p.addView(menuRow("★", "Membership", "Plans aur access", () -> showTab("Courses")));
        p.addView(menuRow("☰", "Blog", "Articles padho", this::showBlog));
        p.addView(menuRow("↗", "Refer & Earn", "Doston ko bulao", this::showRefer));
        p.addView(menuRow("✆", "WhatsApp Support", "Madad ke liye message karo", () -> openUrl(WHATSAPP_URL)));
        p.addView(menuRow("⤴", "App Share Karo", "Doston ko bhejo", this::shareApp));
        p.addView(space(8));
        Button logout = dangerBtn("Logout");
        logout.setOnClickListener(v -> confirmLogout());
        p.addView(logout, new LinearLayout.LayoutParams(-1, dp(52)));
        p.addView(space(16));
        TextView ver = txt("Stock Scorcher • Learn | Analyze | Grow\nEducational content only, not financial advice.", 11, MUTED);
        ver.setGravity(Gravity.CENTER);
        ver.setLineSpacing(dp(3), 1f);
        p.addView(ver);

        content.addView(scroll(p));
        animatePage(p);
        loadAccess(courseLine, memberLine);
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
                .setPositiveButton("Logout", (d, w) -> { api.logout(); authSignup = false; showAuth(); })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void editProfile() {
        LinearLayout box = dialogBox();
        box.addView(eyebrow("PROFILE"));
        box.addView(bold("Naam Badlo", 22, TEXT));
        box.addView(space(14));
        EditText name = input("Tumhara naam");
        name.setText(displayName());
        name.setSelection(name.length());
        box.addView(fieldLabel("Naam"));
        box.addView(name, new LinearLayout.LayoutParams(-1, dp(54)));
        box.addView(space(8));
        box.addView(txt("Email: " + api.getEmail(), 13, MUTED));
        box.addView(space(16));
        Button save = primaryBtn("Save Karo");
        box.addView(save, new LinearLayout.LayoutParams(-1, dp(52)));
        box.addView(space(8));
        Button cancel = ghostBtn("Cancel");
        box.addView(cancel, new LinearLayout.LayoutParams(-1, dp(48)));
        PopupWindow pw = sheet(box);
        save.setOnClickListener(v -> {
            String n = name.getText().toString().trim();
            if (n.length() < 2) { toast("Naam likho"); return; }
            save.setEnabled(false);
            run(() -> {
                try {
                    api.updateProfile(n);
                    runUi(() -> { pw.dismiss(); toast("Profile update ho gaya ✓"); showTab("Profile"); });
                } catch (Exception e) {
                    runUi(() -> { save.setEnabled(true); message("Update nahi hua", e.getMessage()); });
                }
            });
        });
        cancel.setOnClickListener(v -> pw.dismiss());
        pw.showAtLocation(root, Gravity.BOTTOM, 0, 0);
    }

    private void showRefer() {
        String uid = api.getUid() == null ? "" : api.getUid();
        String link = SITE + "/?ref=" + uid.substring(0, Math.min(8, uid.length()));
        LinearLayout box = dialogBox();
        box.addView(eyebrow("REFER & EARN"));
        box.addView(bold("Doston ko Stock Scorcher se jodo", 21, TEXT));
        box.addView(space(8));
        box.addView(txt("Apna link share karo. Dost free classes se shuru kar sakte hain.", 13.5f, MUTED));
        box.addView(space(14));
        TextView code = txt(link, 13, GOLD);
        code.setPadding(dp(16), dp(16), dp(16), dp(16));
        code.setBackground(round(CARD_2, 16));
        box.addView(code);
        box.addView(space(14));
        Button copy = primaryBtn("Link Copy Karo");
        box.addView(copy, new LinearLayout.LayoutParams(-1, dp(52)));
        box.addView(space(8));
        Button share = secondaryBtn("Share Karo");
        share.setGravity(Gravity.CENTER);
        box.addView(share, new LinearLayout.LayoutParams(-1, dp(50)));
        PopupWindow pw = sheet(box);
        copy.setOnClickListener(v -> {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Stock Scorcher", link));
            toast("Link copy ho gaya ✓");
        });
        share.setOnClickListener(v -> shareText("Stock market seekhna hai? Stock Scorcher ki free Day 1-3 classes try karo: " + link));
        pw.showAtLocation(root, Gravity.BOTTOM, 0, 0);
    }

    // ---------- BLOG ----------
    private void showBlog() {
        shell("Home");
        tab = "Blog";
        LinearLayout p = page();
        p.addView(eyebrow("STOCK SCORCHER BLOG"));
        p.addView(bold("Seekhne wale\nArticles", 28, TEXT));
        p.addView(space(6));
        p.addView(txt("Beginners ke liye asaan Hindi me — roz kuch naya seekho.", 14, MUTED));
        p.addView(space(16));
        TextView loading = txt("Articles load ho rahe hain…", 14, MUTED);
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
                        c.setOnClickListener(v -> openUrl(SITE + "/blog"));
                        p.addView(c);
                        p.addView(space(12));
                    }
                });
            } catch (Exception e) {
                runUi(() -> loading.setText("Articles load nahi hue. Website par blog kholo: stockscorcher.com/blog"));
            }
        });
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
                JSONObject order = api.createOrder(price);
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
                boolean ok = api.verifyPayment(orderId, paymentId, signature, pendingPrice, null);
                if (!ok) throw new Exception("Payment verify nahi hua.");
                if ("course".equals(pendingType))
                    api.saveCoursePurchase(pendingId, pendingName, pendingPrice, pendingPrice, paymentId, orderId);
                else
                    api.saveMembership(pendingId, pendingPrice, pendingPrice, paymentId, orderId);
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
        message("Payment cancel ho gaya", "Koi paisa record nahi hua. Jab chaaho phir try karo.");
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
        TextView brand = bold("STOCK SCORCHER", 15, GOLD);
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
        toggle.setBackground(round(CARD, 18));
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
        free.addView(bold("Pehle free me seekho", 19, TEXT));
        free.addView(txt("Account banakar free classes ka access lo — bina paisa lagaye.", 13, Color.rgb(210, 214, 226)));
        free.addView(space(12));
        Button freeBtn = secondaryBtn("Free Classes Dekho");
        freeBtn.setGravity(Gravity.CENTER);
        freeBtn.setOnClickListener(v -> openUrl(FREE_URL));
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
        b.setTextColor(selected ? Color.BLACK : MUTED);
        b.setBackground(selected ? round(GOLD, 14) : round(Color.TRANSPARENT, 14));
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
                runUi(() -> showTab("Home"));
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
        root.setBackground(ambientBg());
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
        TextView brand = bold("STOCK SCORCHER", 22, TEXT);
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
        TextView tag = txt("LEARN  •  ANALYZE  •  GROW", 12, GOLD);
        tag.setGravity(Gravity.CENTER);
        tag.setLetterSpacing(0.18f);
        col.addView(tag);
        col.addView(space(6));
        TextView sub = txt("Stock Market Education in Hindi", 13, MUTED);
        sub.setGravity(Gravity.CENTER);
        col.addView(sub);
        root.addView(col, new FrameLayout.LayoutParams(-1, -1));
        col.setAlpha(0f);
        col.setScaleX(0.96f);
        col.setScaleY(0.96f);
        col.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(550).start();
        root.postDelayed(() -> {
            if (api.isLoggedIn()) showTab("Home"); else showAuth();
        }, 1400);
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
        c.setBackground(glassBg(24, Color.argb(242,19,23,35), Color.rgb(52,58,78)));
        c.setElevation(dp(7));
        return c;
    }
    private GradientDrawable glassBg(int radius, int base, int stroke) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.argb(250,30,35,52), base, Color.argb(245,11,14,22)});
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
                new int[]{Color.rgb(18,17,12), BG, Color.rgb(5,7,12)});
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
            box.setBackground(glassBg(18, Color.argb(210,16,19,29), Color.rgb(92,76,20)));
            box.setElevation(dp(6));
            TextView v = bold(stats[i][0], 17, GOLD); v.setGravity(Gravity.CENTER);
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
        c.setBackground(glassBg(24, Color.argb(245,24,22,14), GOLD_D));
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
                line.setBackground(round(Color.rgb(92,76,20), 2));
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
                    .setStartDelay(Math.min(i * 45L, 360L))
                    .setDuration(420)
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
                paint.setColor(Color.argb(7, 250, 204, 21));
                canvas.drawCircle(w * 0.88f, dp(30), dp(46) * i, paint);
                paint.setColor(Color.argb(5, 52, 211, 153));
                canvas.drawCircle(w * 0.06f, dp(150), dp(38) * i, paint);
            }
        }
    }
    private LinearLayout gradientCard() {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(dp(20), dp(20), dp(20), dp(20));
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.rgb(58, 48, 14), Color.rgb(24, 25, 38), Color.rgb(10, 13, 22)});
        g.setCornerRadius(dp(28));
        g.setStroke(dp(1), Color.rgb(140, 112, 28));
        c.setBackground(g);
        c.setElevation(dp(16));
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
        v.setTextSize(size);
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
        TextView v = bold(t, 11, GOLD);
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
            TextView a = bold(action + "  →", 13, GOLD);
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
        b.setTextColor(Color.BLACK);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.rgb(253, 224, 71), GOLD, GOLD_D});
        g.setCornerRadius(dp(16));
        g.setStroke(dp(1), Color.rgb(255,236,150));
        b.setBackground(g);
        b.setMinHeight(0);
        b.setPadding(dp(16), 0, dp(16), 0);
        b.setElevation(dp(10));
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
        b.setBackground(roundStroke(CARD_2, 16, STROKE));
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
        e.setHintTextColor(Color.rgb(107, 114, 128));
        e.setTextColor(TEXT);
        e.setTextSize(15);
        e.setSingleLine(true);
        e.setPadding(dp(16), 0, dp(16), 0);
        e.setBackground(roundStroke(CARD, 16, STROKE));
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
        shareText("Stock market seekhna hai? Stock Scorcher app try karo — free Day 1-3 classes ke saath: " + SITE);
    }
    private void shareText(String text) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, "Share Stock Scorcher"));
    }
}
