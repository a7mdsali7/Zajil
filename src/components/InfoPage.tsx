"use client";

import { Header } from "./Header";
import { SiteFooter } from "./SiteFooter";
import { useLocale } from "@/lib/i18n/context";

export type InfoSlug = "about" | "terms" | "privacy" | "contact";

type Section = { heading?: string; body: string };
type PageContent = { title: string; updated?: string; sections: Section[] };

const AR: Record<InfoSlug, PageContent> = {
  about: {
    title: "من نحن",
    sections: [
      { body: "مرحباً بكم في زاجل، منصتكم لمتابعة أسعار صرف العملات الأجنبية مقابل الجنيه السوداني." },
      { heading: "مهمتنا", body: "توفير أحدث أسعار العملات في السوق الموازي بدقة وسرعة، لمساعدة المستخدمين على البقاء على اطلاع دائم بالتغيرات الاقتصادية." },
      { heading: "رؤيتنا", body: "أن نكون المصدر الأول والأكثر موثوقية لكل من يبحث عن أسعار صرف العملات في السودان، مع سهولة الاستخدام وتجربة مستخدم ممتازة." },
      { heading: "تنويه هام", body: "الأسعار المعروضة استرشادية، تُجمع من السوق الموازي، وقد تختلف قليلاً عن الأسعار الفعلية وقت التنفيذ. لا نتحمل أي مسؤولية ناتجة عن استخدام هذه المعلومات في المعاملات المالية." },
    ],
  },
  terms: {
    title: "الشروط والأحكام",
    updated: "آخر تحديث: ديسمبر 2026",
    sections: [
      { heading: "1. قبول الشروط", body: "باستخدامك منصة زاجل، فإنك توافق على هذه الشروط والأحكام. إذا كنت لا توافق على أي جزء منها، يرجى عدم استخدام المنصة." },
      { heading: "2. طبيعة الخدمة", body: "توفر زاجل معلومات أسعار صرف العملات لأغراض إرشادية ومعلوماتية فقط، ولا نتحمل مسؤولية أي قرارات مالية تتخذها بناءً عليها." },
      { heading: "3. دقة المعلومات", body: "نبذل قصارى جهدنا لضمان دقة المعلومات وتحديثها، لكننا لا نقدم ضمانات بشأن اكتمالها أو دقتها أو موثوقيتها، فالأسعار تتغير باستمرار." },
      { heading: "4. حقوق الملكية الفكرية", body: "جميع محتويات منصة زاجل ملك لها، ولا يجوز نسخها أو إعادة إنتاجها دون إذن مسبق." },
      { heading: "5. التعديلات", body: "تحتفظ زاجل بالحق في تعديل هذه الشروط في أي وقت دون إشعار مسبق، واستمرارك في الاستخدام يعني قبولك التعديلات." },
    ],
  },
  privacy: {
    title: "سياسة الخصوصية",
    updated: "آخر تحديث: ديسمبر 2026",
    sections: [
      { heading: "1. مقدمة", body: "نحترم في زاجل خصوصيتك، وتوضح هذه السياسة كيف نتعامل مع المعلومات عند استخدامك المنصة." },
      { heading: "2. المعلومات التي نجمعها", body: "لا نجمع أي معلومات شخصية تحدد هويتك، ولا نطلب اسماً أو بريداً أو رقم هاتف. نجمع فقط إحصائيات زيارات مجمعة (عدد الزيارات والدولة بشكل عام) لتحسين الخدمة، دون حفظ عنوان IP أو بيانات شخصية." },
      { heading: "3. التخزين المحلي", body: "يحفظ التطبيق تفضيلاتك، مثل العملة المختارة وإعدادات الإشعارات، على جهازك فقط." },
      { heading: "4. الإشعارات", body: "إذا فعّلت إشعارات تغير الأسعار، يُحفظ اشتراك الإشعارات لغرض إرسال التنبيهات فقط، ويمكنك إيقافها في أي وقت من إعدادات التطبيق أو المتصفح." },
      { heading: "5. التغييرات", body: "نحتفظ بالحق في تحديث هذه السياسة في أي وقت، وننشر أي تغييرات على هذه الصفحة." },
    ],
  },
  contact: {
    title: "اتصل بنا",
    sections: [
      { body: "لأي استفسار أو ملاحظة، تواصل معنا عبر:" },
    ],
  },
};

const EN: Record<InfoSlug, PageContent> = {
  about: {
    title: "About us",
    sections: [
      { body: "Welcome to Zajil, your platform for following foreign currency exchange rates against the Sudanese pound." },
      { heading: "Our mission", body: "To provide the latest parallel-market currency rates accurately and quickly, helping users stay informed about economic changes." },
      { heading: "Our vision", body: "To be the first and most trusted source for anyone looking up currency exchange rates in Sudan, with ease of use and an excellent user experience." },
      { heading: "Important notice", body: "The rates shown are indicative, gathered from the parallel market, and may differ slightly from actual rates at the time of a transaction. We accept no liability arising from using this information in financial transactions." },
    ],
  },
  terms: {
    title: "Terms & conditions",
    updated: "Last updated: December 2026",
    sections: [
      { heading: "1. Accepting the terms", body: "By using the Zajil platform, you agree to these terms and conditions. If you do not agree with any part of them, please do not use the platform." },
      { heading: "2. Nature of the service", body: "Zajil provides currency exchange rate information for guidance and information purposes only, and we accept no responsibility for any financial decisions you make based on it." },
      { heading: "3. Accuracy of information", body: "We do our best to ensure the information is accurate and up to date, but we make no guarantees about its completeness, accuracy or reliability, as rates change constantly." },
      { heading: "4. Intellectual property", body: "All content on the Zajil platform belongs to it and may not be copied or reproduced without prior permission." },
      { heading: "5. Changes", body: "Zajil reserves the right to amend these terms at any time without prior notice, and your continued use means you accept the amendments." },
    ],
  },
  privacy: {
    title: "Privacy policy",
    updated: "Last updated: December 2026",
    sections: [
      { heading: "1. Introduction", body: "At Zajil we respect your privacy, and this policy explains how we handle information when you use the platform." },
      { heading: "2. Information we collect", body: "We do not collect any personal information that identifies you, and we never ask for a name, email or phone number. We only collect aggregate visit statistics (visit counts and country in general) to improve the service, without storing IP addresses or personal data." },
      { heading: "3. Local storage", body: "The app saves your preferences, such as your chosen currency and notification settings, on your device only." },
      { heading: "4. Notifications", body: "If you enable price-change notifications, your notification subscription is stored solely to send alerts, and you can turn them off at any time from the app or browser settings." },
      { heading: "5. Changes", body: "We reserve the right to update this policy at any time, and we will publish any changes on this page." },
    ],
  },
  contact: {
    title: "Contact us",
    sections: [
      { body: "For any question or feedback, reach us through:" },
    ],
  },
};

const CONTACT_LINKS = [
  { labelAr: "تلجرام", labelEn: "Telegram", value: "t.me/zajil_customer", href: "https://t.me/zajil_customer" },
  { labelAr: "فيسبوك", labelEn: "Facebook", value: "facebook.com/zajil.post", href: "https://www.facebook.com/zajil.post" },
  { labelAr: "إنستغرام", labelEn: "Instagram", value: "@zajil.post", href: "https://www.instagram.com/zajil.post" },
  { labelAr: "تيك توك", labelEn: "TikTok", value: "@zajil.post", href: "https://www.tiktok.com/@zajil.post" },
];

export function InfoPage({ slug }: { slug: InfoSlug }) {
  const { locale } = useLocale();
  const content = (locale === "ar" ? AR : EN)[slug];
  return (
    <>
      <Header backHref="/" />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full">
        <div className="rounded-3xl border border-border bg-surface px-5 sm:px-8 py-7 sm:py-9 shadow-sm">
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-deep dark:text-text">
            {content.title}
          </h1>
          <div className="mt-3 h-1 w-14 rounded-full bg-gold" aria-hidden="true" />
          {content.updated ? (
            <p className="mt-4 text-sm text-text2">{content.updated}</p>
          ) : null}
          <div className="mt-5 space-y-5 text-[15px] leading-8 text-text">
            {content.sections.map((section, i) => (
              <section key={i}>
                {section.heading ? (
                  <h2 className="font-display font-bold text-base sm:text-lg text-accent mb-1">
                    {section.heading}
                  </h2>
                ) : null}
                <p className="text-text2">{section.body}</p>
              </section>
            ))}
            {slug === "contact" ? (
              <ul className="space-y-3">
                {CONTACT_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg/60 px-4 py-3 hover:border-accent transition"
                    >
                      <span className="font-display font-bold text-text">
                        {locale === "ar" ? link.labelAr : link.labelEn}
                      </span>
                      <span dir="ltr" className="text-sm text-accent font-medium">
                        {link.value}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
