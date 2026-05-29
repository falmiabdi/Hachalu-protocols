import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Image as ImageIcon, X } from "lucide-react";

import banner1 from "../../assets/banner-1.webp";
import banner2 from "../../assets/banner-2.webp";
import banner3 from "../../assets/banner-3.webp";
import account from "../../assets/account.jpg";

const assetImages = [
  { id: "banner-1", src: banner1, name: "Banner 1" },
  { id: "banner-2", src: banner2, name: "Banner 2" },
  { id: "banner-3", src: banner3, name: "Banner 3" },
  { id: "account", src: account, name: "Account Default" },
];

export default function AssetImageSelector({ onSelect, onDelete, currentImage }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-4">
      {currentImage && (
        <div className="relative w-40 h-40 border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-slate-50 group">
          <img src={currentImage} alt="Selected" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 w-7 h-7 rounded-full shadow-md bg-rose-600 hover:bg-rose-700"
            onClick={() => onDelete?.()}
          >
            <X className="w-4 h-4 text-white" />
          </Button>
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2 border-dashed border-2 py-6 px-8 rounded-xl border-slate-300 hover:border-slate-400 hover:bg-slate-50 transition-all duration-300">
            <ImageIcon className="w-5 h-5 text-slate-500 animate-pulse" />
            <span className="font-semibold text-slate-600">Choose from Assets</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[400px] bg-white p-6 rounded-t-3xl overflow-y-auto">
          <SheetHeader className="pb-4 mb-4 border-b">
            <SheetTitle className="text-xl font-bold text-slate-800">Select Local Asset Image</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {assetImages.map((img) => (
              <div
                key={img.id}
                className="cursor-pointer border border-slate-100 rounded-2xl overflow-hidden hover:shadow-lg hover:border-slate-300 transition-all duration-300 group bg-slate-50"
                onClick={() => {
                  onSelect(img.src);
                  setOpen(false);
                }}
              >
                <div className="h-40 overflow-hidden bg-white">
                  <img src={img.src} alt={img.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="p-3 bg-white border-t border-slate-50 text-center">
                  <p className="text-sm font-bold text-slate-700">{img.name}</p>
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
