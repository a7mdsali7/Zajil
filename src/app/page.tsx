import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "زاجل — بيان توضيحي · Zajil — Official Statement",
  description:
    "بيان توضيحي من زاجل: منصة العملات ليست منصة تداول، وقد تقرر إيقافها نهائياً. — An official statement from Zajil: the currency page was never a trading platform and has been permanently shut down.",
};

const AR = {
  title: "بيان توضيحي مهم | ⚠️",
  paragraphs: [
    "نود أن نوضح للجميع أن منصة زاجل للعملات ليست منصة تداول، بل هي مشروع ثانوي لـ #منصة_زاجل_للنشر على ستوريات الواتساب منذ عام 2019. لدينا حسابان في فيسبوك Zajil - زاجل وإنستغرام @zajil.post، لكنهما غير مفعلين حالياً.",
    "ما حدث هو أن تطبيق العملات يعمل منذ فترة طويلة ( بالعربي كُنا غانجين بيو في الواتساب )، وتم انشاءه لغرض متابعة الأسعار ليس إلا... ولكن حصل تسريب من ستوريات الواتساب إلى تيك توك وفيسبوك بالتزامن مع إرتفاع الدولار مما تسبب في بلبلة وزعزعه.",
    "نؤكد أن زاجل لم تتدخل في البيع أو الشراء، ولا نملك أي علاقة بتجار أو تعاملات مالية ولا نملك حتى أي منصات أخرى.",
    "وبناءً على ما حدث من سوء فهم، قررنا إيقاف منصة العملات نهائياً.",
  ],
  closing: ["شكراً لتفهمكم... ونتعذر جدا عن سوء الفهم.", "كان الله في عون الوطن والمواطن."],
  tagline: "#زاجل ... الرسالة الحقيقية 🕊️",
};

const EN = {
  title: "Important Clarification ⚠️",
  paragraphs: [
    "We would like to make clear to everyone that the Zajil currency page is not a trading platform — it is a side project of #Zajil_Publishing on WhatsApp Stories, running since 2019. We have two accounts: Facebook (Zajil - زاجل) and Instagram (@zajil.post), but both are currently inactive.",
    "The currency app had been running for a long time and was created solely for tracking prices — nothing more. However, its content leaked from WhatsApp Stories to TikTok and Facebook at the same time as the dollar surged, which caused confusion and unrest.",
    "We affirm that Zajil never took part in any buying or selling, has no relationship with any traders or financial dealings, and does not operate any other platforms.",
    "In light of this misunderstanding, we have decided to permanently shut down the currency page.",
  ],
  closing: [
    "Thank you for your understanding — we sincerely apologize for the confusion.",
    "May God protect our nation and its people.",
  ],
  tagline: "#Zajil — the true message 🕊️",
};

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 2.982c2.937 0 3.285.011 4.445.064 1.072.049 1.654.228 2.042.379.513.199.88.437 1.265.822.385.385.623.752.822 1.265.151.388.33.97.379 2.042.053 1.16.064 1.508.064 4.445 0 2.937-.011 3.285-.064 4.445-.049 1.072-.228 1.654-.379 2.042-.199.513-.437.88-.822 1.265-.385.385-.752.623-1.265.822-.388.151-.97.33-2.042.379-1.16.053-1.508.064-4.445.064-2.937 0-3.285-.011-4.445-.064-1.072-.049-1.654-.228-2.042-.379-.513-.199-.88-.437-1.265-.822-.385-.385-.623-.752-.822-1.265-.151-.388-.33-.97-.379-2.042-.053-1.16-.064-1.508-.064-4.445 0-2.937.011-3.285.064-4.445.049-1.072.228-1.654.379-2.042.199-.513.437-.88.822-1.265.385-.385.752-.623 1.265-.822.388-.151.97-.33 2.042-.379 1.16-.053 1.508-.064 4.445-.064M12 1c-2.987 0-3.362.013-4.535.066-1.171.054-1.97.24-2.67.511-.724.281-1.337.658-1.949 1.27-.611.611-.988 1.224-1.269 1.948-.272.7-.458 1.499-.512 2.67C1.013 8.638 1 9.013 1 12s.013 3.362.066 4.535c.054 1.171.24 1.97.512 2.67.281.724.658 1.337 1.269 1.949.612.611 1.225.988 1.949 1.269.7.272 1.499.458 2.67.512C8.638 22.987 9.013 23 12 23s3.362-.013 4.535-.066c1.171-.054 1.97-.24 2.67-.512.724-.281 1.337-.658 1.949-1.269.611-.612.988-1.225 1.269-1.949.272-.7.458-1.499.512-2.67.053-1.173.066-1.548.066-4.535s-.013-3.362-.066-4.535c-.054-1.171-.24-1.97-.512-2.67-.281-.724-.658-1.337-1.269-1.949-.612-.611-1.225-.988-1.949-1.269-.7-.272-1.499-.458-2.67-.512C15.362 1.013 14.987 1 12 1zm0 5.351A5.649 5.649 0 0 0 6.351 12 5.649 5.649 0 0 0 12 17.649 5.649 5.649 0 0 0 17.649 12 5.649 5.649 0 0 0 12 6.351zm0 9.316A3.667 3.667 0 1 1 12 8.333a3.667 3.667 0 0 1 0 7.334zm5.872-9.539a1.32 1.32 0 1 1-2.64 0 1.32 1.32 0 0 1 2.64 0z" />
    </svg>
  );
}

function FacebookButton({ label }: { label: string }) {
  return (
    <a
      href="https://www.facebook.com/real.zajil"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white transition-transform hover:scale-105"
      style={{ background: "#1877F2" }}
    >
      <FacebookIcon />
      <span>{label}</span>
    </a>
  );
}

function InstagramButton({ label }: { label: string }) {
  return (
    <a
      href="https://www.instagram.com/zajil.post"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white transition-transform hover:scale-105"
      style={{
        background:
          "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
      }}
    >
      <InstagramIcon />
      <span>{label}</span>
    </a>
  );
}

export default function ClosurePage() {
  return (
    <main
      className="flex min-h-dvh items-center justify-center px-4 py-10 sm:py-16"
      style={{ background: "var(--hero-gradient)" }}
    >
      <article className="w-full max-w-2xl space-y-8 rounded-3xl border border-border bg-surface p-5 shadow-2xl sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/closure.jpg"
          alt="تم إيقاف منصة زاجل للعملات — Zajil currency page closed"
          width={1250}
          height={1250}
          className="mx-auto w-full max-w-md rounded-2xl"
        />

        {/* Arabic */}
        <section dir="rtl" className="space-y-4 text-right">
          <h1 className="text-center font-display text-2xl font-extrabold text-text sm:text-3xl">
            {AR.title}
          </h1>
          <div className="space-y-4 text-[15px] leading-8 text-text2 sm:text-base">
            {AR.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {AR.closing.map((p, i) => (
              <p key={i} className="font-bold text-text">
                {p}
              </p>
            ))}
          </div>
          <p className="pt-1 text-center font-display text-lg font-extrabold text-accent">
            {AR.tagline}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <FacebookButton label="فيسبوك" />
            <InstagramButton label="إنستغرام" />
          </div>
        </section>

        <hr className="border-border" />

        {/* English */}
        <section dir="ltr" className="space-y-4 text-left">
          <h2 className="text-center font-display text-xl font-extrabold text-text sm:text-2xl">
            {EN.title}
          </h2>
          <div className="space-y-4 text-[15px] leading-7 text-text2 sm:text-base">
            {EN.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {EN.closing.map((p, i) => (
              <p key={i} className="font-bold text-text">
                {p}
              </p>
            ))}
          </div>
          <p className="pt-1 text-center font-display text-base font-extrabold text-accent">
            {EN.tagline}
          </p>
        </section>

        {/* Verified references */}
        <footer className="space-y-3 border-t border-border pt-6">
          <p className="text-center text-xs text-text2">
            الحساب الرسمي · Official account
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <FacebookButton label="فيسبوك · Facebook" />
            <InstagramButton label="إنستغرام · Instagram" />
          </div>
        </footer>
      </article>
    </main>
  );
}
