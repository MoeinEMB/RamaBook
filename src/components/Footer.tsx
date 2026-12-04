import { Linkedin } from 'lucide-react';

const FOOTER_LOGOS = [
  {
    src: '/assets/aistudio/Gemini_Generated_Image_4scvur4scvur4scv_1aa20fab.jpg',
    alt: 'لوگوی رامابوک',
    title: 'رامابوک',
    fillTile: true,
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image_kiktsmkiktsmkikt_72d55de1.jpg',
    alt: 'لوگوی انجمن علمی مدیریت دانشگاه بین‌المللی امام خمینی (ره)',
    title: 'انجمن علمی مدیریت دانشگاه بین‌المللی امام خمینی (ره)',
    fillTile: false,
  },
  {
    src: '/assets/aistudio/images_e54d82af.png',
    alt: 'لوگوی دانشگاه بین‌المللی امام خمینی (ره)',
    title: 'دانشگاه بین‌المللی امام خمینی (ره)',
    fillTile: false,
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-14 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-7 text-xs text-slate-500 sm:px-6 md:flex-row lg:px-8">
        <div className="flex flex-col items-center gap-4 md:flex-row md:gap-5">
          <div
            aria-label="نشان‌های رسمی رامابوک، انجمن علمی مدیریت و دانشگاه بین‌المللی امام خمینی"
            className="flex shrink-0 items-center gap-2.5 sm:gap-3"
          >
            {FOOTER_LOGOS.map((logo) => (
              <div
                key={logo.src}
                title={logo.title}
                className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/85 bg-white shadow-2xs transition-transform duration-150 hover:-translate-y-0.5 sm:h-[68px] sm:w-[68px] ${
                  logo.fillTile ? 'p-0' : 'p-1.5'
                }`}
              >
                <img
                  src={logo.src}
                  alt={logo.alt}
                  loading="lazy"
                  decoding="async"
                  className={
                    logo.fillTile
                      ? 'h-full w-full object-cover'
                      : 'h-full w-full object-contain'
                  }
                />
              </div>
            ))}
          </div>

          <p className="max-w-md text-center leading-relaxed md:text-right">
            پروژه اوپن‌سورس رامابوک — کاری از انجمن علمی مدیریت، دانشکده علوم اجتماعی دانشگاه بین‌المللی امام خمینی (ره)
          </p>
        </div>

        <a
          href="https://www.linkedin.com/in/mmoein-moradi/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>لینکدین</span>
        </a>
      </div>
    </footer>
  );
}
