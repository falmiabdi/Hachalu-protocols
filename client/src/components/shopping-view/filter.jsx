import { filterOptions } from "@/config";
import { Fragment } from "react";
import { Label } from "../ui/label";
import { Checkbox } from "../ui/checkbox";
import { Separator } from "../ui/separator";
import { Input } from "../ui/input";

function ProductFilter({ filters, handleFilter, priceRange, setPriceRange }) {
  return (
    <div className="bg-background rounded-lg shadow-sm">
      <div className="p-4 border-b">
        <h2 className="text-lg font-extrabold">Filters</h2>
      </div>
      <div className="p-4 space-y-4">
        {/* Price range */}
        <div>
          <h3 className="text-base font-bold">Price (ETB)</h3>
          <div className="mt-2 flex items-center gap-2">
            <Input
              type="number"
              min="0"
              placeholder="Min"
              value={priceRange?.min ?? ""}
              onChange={(e) => setPriceRange((p) => ({ ...p, min: e.target.value }))}
              className="h-9"
            />
            <span className="text-slate-400">–</span>
            <Input
              type="number"
              min="0"
              placeholder="Max"
              value={priceRange?.max ?? ""}
              onChange={(e) => setPriceRange((p) => ({ ...p, max: e.target.value }))}
              className="h-9"
            />
          </div>
          {(priceRange?.min || priceRange?.max) && (
            <button
              type="button"
              onClick={() => setPriceRange({ min: "", max: "" })}
              className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
            >
              Clear price
            </button>
          )}
        </div>
        <Separator />
       {Object.keys(filterOptions).map((keyItem) => (
           <Fragment key={keyItem}>
             <div>
               <h3 className="text-base font-bold">{keyItem}</h3>
               <div className="grid gap-2 mt-2">
                 {filterOptions[keyItem].map((option) => (
                   <Label key={option.id} className="flex font-medium items-center gap-2 ">
                     <Checkbox
                       checked={
                         filters &&
                         Object.keys(filters).length > 0 &&
                         filters[keyItem] &&
                         filters[keyItem].indexOf(option.id) > -1
                       }
                       onCheckedChange={() => handleFilter(keyItem, option.id)}
                     />
                     {option.label}
                   </Label>
                 ))}
               </div>
             </div>
             <Separator />
           </Fragment>
         ))}
      </div>
    </div>
  );
}

export default ProductFilter;
