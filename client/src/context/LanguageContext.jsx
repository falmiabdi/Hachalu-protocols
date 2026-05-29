import React, { createContext, useContext, useState, useEffect } from "react";

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem("currentLanguage") || "en";
  });

  const changeLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem("currentLanguage", newLang);
    // Dispatch a global event so any other non-react listeners can update
    window.dispatchEvent(new Event("languagechange"));
  };

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
