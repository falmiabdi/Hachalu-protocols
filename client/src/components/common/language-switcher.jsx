import { Button } from "@/components/ui/button";
import { Check, Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/context/LanguageContext";

const languages = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "am", label: "አማርኛ", flag: "🇪🇹" },
  { code: "om", label: "Afaan Oromo", flag: "🇪🇹" },
];

export function LanguageSwitcher() {
  const { lang: selectedLang, changeLanguage } = useLanguage();

  const currentLangObj = languages.find(l => l.code === selectedLang) || languages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="flex items-center gap-1.5 px-3 py-1.5 h-9 rounded-full border border-slate-200 hover:bg-slate-50 transition-colors">
          <Globe className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-700">{currentLangObj.flag} {currentLangObj.code.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[150px] bg-white border border-slate-100 rounded-xl shadow-lg p-1">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => changeLanguage(lang.code)}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm cursor-pointer hover:bg-slate-50 focus:bg-slate-50"
          >
            <span className="flex items-center gap-2">
              <span className="text-base">{lang.flag}</span>
              <span className="font-medium text-slate-700">{lang.label}</span>
            </span>
            {selectedLang === lang.code && <Check className="w-4 h-4 text-slate-900" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
