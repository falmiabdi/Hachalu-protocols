import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSelector } from "react-redux";
import accImg from "@/assets/suit (1).png";
import Address from "@/components/shopping-view/address";
import ShoppingOrders from "@/components/shopping-view/orders";
import ChangePassword from "@/components/shopping-view/change-password";
import WishlistTab from "@/components/shopping-view/wishlist";
import { ChatPanel } from "@/components/common/chat-panel";
import MessagesInbox from "@/components/common/messages-inbox";
import ManageAccountPanel from "@/components/common/manage-account-panel";

function ShoppingAccount() {
  const { user } = useSelector((state) => state.auth);
  // Show the banner the buyer set themselves (Manage Account → Change Banner);
  // fall back to the default storefront image when they haven't uploaded one.
  const bannerSrc = user?.profileBanner || accImg;

  return (
    <div className="flex flex-col">
      <div className="relative h-[300px] w-full overflow-hidden bg-muted">
        <img
          src={bannerSrc}
          alt={user?.userName ? `${user.userName}'s banner` : "Account banner"}
          className="h-full w-full object-cover object-center"
        />
      </div>
      <div className="container mx-auto grid grid-cols-1 gap-8 py-8">
        <div className="flex flex-col rounded-lg border bg-background p-6 shadow-sm">
          <Tabs defaultValue="orders">
            <TabsList>
              <TabsTrigger value="orders">Orders</TabsTrigger>
              <TabsTrigger value="manage">Manage Account</TabsTrigger>
              <TabsTrigger value="wishlist">Wishlist</TabsTrigger>
              <TabsTrigger value="messages">Messages</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="support">Support</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
            </TabsList>
            <TabsContent value="orders">
              <ShoppingOrders />
            </TabsContent>
            <TabsContent value="manage">
              <div className="py-4">
                <h3 className="mb-1 text-lg font-bold text-foreground">Manage Account</h3>
                <p className="mb-4 text-sm text-muted-foreground">
                  Personalize your profile — update your picture and cover banner anytime.
                </p>
                <ManageAccountPanel />
              </div>
            </TabsContent>
            <TabsContent value="wishlist">
              <WishlistTab />
            </TabsContent>
            <TabsContent value="messages">
              <div className="pt-6 md:pt-8">
                <h3 className="mb-1 text-lg font-bold text-foreground">Your Messages</h3>
                <p className="mb-4 text-sm text-muted-foreground">
                  Chat with sellers about products and orders, and coordinate with delivery agents.
                </p>
                <MessagesInbox emptyHint="No chats yet. Message a seller from a product page or a delivery agent from your order to start." />
              </div>
            </TabsContent>
            <TabsContent value="address">
              <Address />
            </TabsContent>
            <TabsContent value="support">
              <div className="max-w-xl py-4">
                <h3 className="mb-1 text-lg font-bold text-slate-900">Help & Support</h3>
                <p className="mb-4 text-sm text-slate-500">
                  Chat with the StarGebeya support team. We typically reply within a few hours.
                </p>
                <ChatPanel context={{ context: "support" }} />
              </div>
            </TabsContent>
            <TabsContent value="security">
              <ChangePassword />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

export default ShoppingAccount;
