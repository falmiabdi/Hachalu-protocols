import React, { useEffect, useState, Fragment } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchSellerProducts,
  addSellerProduct,
  editSellerProduct,
  deleteSellerProduct,
} from "@/store/seller/products-slice";
import { ShoppingBag, PlusCircle, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/use-toast";
import CommonForm from "@/components/common/form";
import { addProductFormElements } from "@/config";
import ProductImageUpload from "@/components/admin-view/image-upload";

const initialFormData = {
  image: "",
  title: "",
  description: "",
  category: "",
  brand: "",
  price: "",
  salePrice: "",
  totalStock: "",
};

function SellerProducts() {
  const dispatch = useDispatch();
  const { productList, isLoading } = useSelector((state) => state.sellerProducts);
  const { toast } = useToast();

  const [openCreateProductsDialog, setOpenCreateProductsDialog] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [currentEditedId, setCurrentEditedId] = useState(null);
  
  const [imageFile, setImageFile] = useState(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [imageLoadingState, setImageLoadingState] = useState(false);

  const [selectedFilters, setSelectedFilters] = useState(() => {
    try {
      const saved = localStorage.getItem("sellerSelectedCategories");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    dispatch(fetchSellerProducts());
  }, [dispatch]);

  useEffect(() => {
    const handleFilterChange = (e) => {
      setSelectedFilters(e.detail || []);
    };
    window.addEventListener("sellerCategoriesChanged", handleFilterChange);
    return () => {
      window.removeEventListener("sellerCategoriesChanged", handleFilterChange);
    };
  }, []);

  function onSubmit(event) {
    event.preventDefault();
    const submitData = {
      ...formData,
      image: uploadedImageUrl,
      price: parseFloat(formData.price),
      salePrice: formData.salePrice ? parseFloat(formData.salePrice) : 0,
      totalStock: parseInt(formData.totalStock, 10),
    };

    if (currentEditedId !== null) {
      dispatch(
        editSellerProduct({
          id: currentEditedId,
          formData: submitData,
        })
      ).then((data) => {
        if (data?.payload?.success) {
          dispatch(fetchSellerProducts());
          setFormData(initialFormData);
          setOpenCreateProductsDialog(false);
          setCurrentEditedId(null);
          setUploadedImageUrl("");
          setImageFile(null);
          toast({
            title: "Product updated successfully",
          });
        }
      });
    } else {
      dispatch(addSellerProduct(submitData)).then((data) => {
        if (data?.payload?.success) {
          dispatch(fetchSellerProducts());
          setOpenCreateProductsDialog(false);
          setImageFile(null);
          setUploadedImageUrl("");
          setFormData(initialFormData);
          toast({
            title: "Product added successfully",
          });
        }
      });
    }
  }

  function handleDelete(productId) {
    dispatch(deleteSellerProduct(productId)).then((data) => {
      if (data?.payload?.success) {
        dispatch(fetchSellerProducts());
        toast({
          title: "Product deleted successfully",
        });
      }
    });
  }

  function isFormValid() {
    return (
      formData.title !== "" &&
      formData.description !== "" &&
      formData.category !== "" &&
      formData.brand !== "" &&
      formData.price !== "" &&
      formData.totalStock !== "" &&
      uploadedImageUrl !== ""
    );
  }

  const filteredProducts = selectedFilters.length > 0
    ? productList.filter((product) => selectedFilters.includes(product.category))
    : productList;

  return (
    <Fragment>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-row justify-between items-center pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Shop Inventory</h1>
            <p className="text-gray-400 font-semibold text-xs mt-1">
              Manage and add products for your storefront.
              {selectedFilters.length > 0 && ` (Filtered by ${selectedFilters.length} categories)`}
            </p>
          </div>
          <Button
            onClick={() => {
              setFormData(initialFormData);
              setCurrentEditedId(null);
              setUploadedImageUrl("");
              setImageFile(null);
              setOpenCreateProductsDialog(true);
            }}
            className="bg-[#171e2b] text-[#ddb3a3] hover:bg-[#171e2b]/90 font-bold flex gap-2 items-center rounded-lg shadow-md accent-button"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Product</span>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            <Skeleton className="h-64 bg-gray-200" />
            <Skeleton className="h-64 bg-gray-200" />
            <Skeleton className="h-64 bg-gray-200" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 bg-white border border-dashed rounded-xl shadow-sm">
            <div className="p-4 bg-[#ddb3a3]/10 rounded-full text-[#ddb3a3] mb-4">
              <ShoppingBag className="w-12 h-12" />
            </div>
            <h2 className="text-[#171e2b] font-bold text-lg">No Products Found</h2>
            <p className="text-gray-400 font-medium text-sm mt-1 max-w-sm text-center">
              {selectedFilters.length > 0
                ? "Try clearing some category filters in the sidebar to view all products."
                : "Click the button above to post your first storefront product listing!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <Card
                key={product._id}
                className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transform hover:scale-102 transition-all duration-300 animate-scale-hover cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.title}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <ShoppingBag className="w-16 h-16 text-gray-300" />
                    )}
                    {product.totalStock === 0 && (
                      <div className="absolute top-2 right-2 bg-red-500 text-white text-xxs font-black px-2 py-0.5 rounded shadow">
                        Out of Stock
                      </div>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-bold text-[#171e2b] truncate text-base">{product.title}</h3>
                    <p className="text-gray-400 text-xxs font-bold uppercase tracking-wider mt-1">{product.category}</p>
                    <div className="flex justify-between items-center mt-4">
                      <span className="text-[#171e2b] font-black text-lg">${product.price.toFixed(2)}</span>
                      <div className={`px-2 py-0.5 rounded text-xxs font-bold border ${
                        product.totalStock > 10
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                          : product.totalStock > 0
                          ? "bg-amber-50 text-amber-600 border-amber-100"
                          : "bg-rose-50 text-rose-600 border-rose-100"
                      }`}>
                        {product.totalStock > 10 ? "In Stock" : product.totalStock > 0 ? "Low Stock" : "Out of Stock"}
                      </div>
                    </div>
                  </CardContent>
                </div>
                <CardFooter className="p-4 pt-0 flex justify-between gap-3 border-t border-slate-50 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 flex gap-1.5 items-center text-slate-700 hover:text-slate-900 border-slate-200"
                    onClick={() => {
                      setFormData({
                        title: product.title || "",
                        description: product.description || "",
                        category: product.category || "",
                        brand: product.brand || "",
                        price: product.price ? product.price.toString() : "",
                        salePrice: product.salePrice ? product.salePrice.toString() : "",
                        totalStock: product.totalStock ? product.totalStock.toString() : "",
                      });
                      setUploadedImageUrl(product.image || "");
                      setCurrentEditedId(product._id);
                      setOpenCreateProductsDialog(true);
                    }}
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="flex-1 flex gap-1.5 items-center bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 hover:text-rose-700"
                    onClick={() => handleDelete(product._id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Sheet
        open={openCreateProductsDialog}
        onOpenChange={() => {
          setOpenCreateProductsDialog(false);
          setCurrentEditedId(null);
          setFormData(initialFormData);
          setUploadedImageUrl("");
        }}
      >
        <SheetContent side="right" className="overflow-auto bg-white p-6">
          <SheetHeader className="pb-4 mb-4 border-b">
            <SheetTitle className="text-xl font-bold text-slate-800">
              {currentEditedId !== null ? "Edit Product" : "Add New Product"}
            </SheetTitle>
          </SheetHeader>
          <div className="space-y-6">
            <div>
              <ProductImageUpload
                imageFile={imageFile}
                setImageFile={setImageFile}
                uploadedImageUrl={uploadedImageUrl}
                setUploadedImageUrl={setUploadedImageUrl}
                setImageLoadingState={setImageLoadingState}
                imageLoadingState={imageLoadingState}
                isEditMode={currentEditedId !== null}
                isCustomStyling={true}
              />
            </div>
            <CommonForm
              onSubmit={onSubmit}
              formData={formData}
              setFormData={setFormData}
              buttonText={currentEditedId !== null ? "Update Product" : "Publish Product"}
              formControls={addProductFormElements}
              isBtnDisabled={!isFormValid()}
            />
          </div>
        </SheetContent>
      </Sheet>
    </Fragment>
  );
}

export default SellerProducts;
