import ProductImageUpload from "@/components/admin-view/image-upload";
import { Button } from "@/components/ui/button";
import { addFeatureImage, getFeatureImages, deleteFeatureImage } from "@/store/common-slice";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Store, ShoppingBag, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

function AdminDashboard() {
  const [imageFile, setImageFile] = useState(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [imageLoadingState, setImageLoadingState] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { featureImageList } = useSelector((state) => state.commonFeature);

  function handleUploadFeatureImage() {
    dispatch(addFeatureImage(uploadedImageUrl)).then((data) => {
      if (data?.payload?.success) {
        dispatch(getFeatureImages());
        setImageFile(null);
        setUploadedImageUrl("");
      }
    });
  }

  function handleDeleteFeatureImage(id) {
    dispatch(deleteFeatureImage(id)).then((data) => {
      if (data?.payload?.success) {
        dispatch(getFeatureImages());
      }
    });
  }

  useEffect(() => {
    dispatch(getFeatureImages());
  }, [dispatch]);

  const statCards = [
    {
      title: "Total Sellers",
      value: 14,
      description: "Active suit vendors",
      icon: <Store className="w-6 h-6 text-[#0f172a]" />,
      bg: "bg-orange-50 border border-orange-100",
      action: () => navigate("/admin/sellers"),
      actionLabel: "Manage Sellers",
    },
    {
      title: "Registered Users",
      value: 1245,
      description: "Students & buyers",
      icon: <Users className="w-6 h-6 text-[#0f172a]" />,
      bg: "bg-blue-50 border border-blue-100",
      action: () => navigate("/admin/users"),
      actionLabel: "View Users",
    },
    {
      title: "Total Orders",
      value: 320,
      description: "Completed transactions",
      icon: <ShoppingBag className="w-6 h-6 text-[#0f172a]" />,
      bg: "bg-emerald-50 border border-emerald-100",
      action: () => navigate("/admin/orders"),
      actionLabel: "View Orders",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">Admin Dashboard</h1>
        <p className="text-gray-500 font-semibold text-sm">Overview of SuitGebeya marketplace operations and platform management.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((card, idx) => (
          <Card key={idx} className={`${card.bg} shadow-sm overflow-hidden transform hover:scale-102 hover:shadow-md transition-all duration-300 flex flex-col justify-between`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {card.title}
              </CardTitle>
              <div className="p-2 bg-white rounded-lg shadow-sm">{card.icon}</div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-[#0f172a]">{card.value}</div>
              <p className="text-xs font-medium text-gray-400 mt-1 mb-4">{card.description}</p>
              <Button onClick={card.action} variant="outline" size="sm" className="w-full justify-between bg-white/50 hover:bg-white border-0 shadow-sm font-bold text-[#0f172a]">
                {card.actionLabel}
                <ArrowRight className="w-4 h-4 ml-2 text-gray-400" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm space-y-6">
        <div className="flex flex-col gap-2 border-b border-gray-100 pb-4">
          <h2 className="text-xl font-extrabold text-[#0f172a] tracking-tight">Featured Banner Management</h2>
          <p className="text-gray-500 font-semibold text-xs">Upload promotional banners for the graduation season homepage carousel.</p>
        </div>
        
        <ProductImageUpload
          imageFile={imageFile}
          setImageFile={setImageFile}
          uploadedImageUrl={uploadedImageUrl}
          setUploadedImageUrl={setUploadedImageUrl}
          setImageLoadingState={setImageLoadingState}
          imageLoadingState={imageLoadingState}
          isCustomStyling={true}
        />
        <Button onClick={handleUploadFeatureImage} className="w-full bg-[#0f172a] text-white hover:bg-black font-bold h-12">
          Upload Banner Image
        </Button>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-5">
          {featureImageList && featureImageList.length > 0
            ? featureImageList.map((featureImgItem) => (
                <div key={featureImgItem._id || featureImgItem.image} className="relative group overflow-hidden rounded-xl border border-gray-200">
                  <img
                    src={featureImgItem.image}
                    className="w-full h-[200px] object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      onClick={() => handleDeleteFeatureImage(featureImgItem._id)}
                      className="bg-red-600 hover:bg-red-700 text-white font-bold"
                      size="sm"
                    >
                      Delete Banner
                    </Button>
                  </div>
                </div>
              ))
            : null}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
