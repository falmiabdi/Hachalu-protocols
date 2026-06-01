const Cart = require("../../models/Cart");
const Product = require("../../models/Product");

const addToCart = async (req, res) => {
   try {
     const { userId, productId, quantity } = req.body;

     if (!userId || !productId || quantity <= 0) {
       return res.status(400).json({
         success: false,
         message: "Invalid data provided!",
       });
     }

     const product = await Product.findById(productId);

     if (!product) {
       return res.status(404).json({
         success: false,
         message: "Product not found",
       });
     }

     // First try to update quantity if item already exists
     let cart = await Cart.findOneAndUpdate(
       { userId, "items.productId": productId },
       { $inc: { "items.$.quantity": quantity } },
       { new: true }
     );

     // If no document was updated (item didn't exist), add new item
     if (!cart) {
       cart = await Cart.findOneAndUpdate(
         { userId },
         { 
           $setOnInsert: { userId },
           $push: { items: { productId, quantity } }
         },
         { upsert: true, new: true }
       );
     }

     await cart.populate({
       path: "items.productId",
       select: "image title price salePrice",
     });

     const populateCartItems = cart.items.map((item) => ({
       productId: item.productId ? item.productId._id : null,
       image: item.productId ? item.productId.image : null,
       title: item.productId ? item.productId.title : "Product not found",
       price: item.productId ? item.productId.price : null,
       salePrice: item.productId ? item.productId.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         ...cart._doc,
         items: populateCartItems,
       },
     });
   } catch (error) {
     console.log(error);
     res.status(500).json({
       success: false,
       message: error.message || "Error",
     });
   }
 };

const fetchCartItems = async (req, res) => {
   try {
     const { userId } = req.params;

     if (!userId) {
       return res.status(400).json({
         success: false,
         message: "User id is mandatory!",
       });
     }

     const cart = await Cart.findOne({ userId }).populate({
       path: "items.productId",
       select: "image title price salePrice",
     });

     if (!cart) {
       return res.status(200).json({
         success: true,
         data: {
           userId,
           items: [],
         },
       });
     }

     // Remove items where product no longer exists (productId is null after population)
     const validItems = cart.items.filter(
       (productItem) => productItem.productId
     );

     // If we found invalid items, update the cart atomically
     if (validItems.length < cart.items.length) {
       await Cart.findOneAndUpdate(
         { userId },
         { $set: { items: validItems } },
         { new: true }
       );
       
       // Refetch the cart to get updated data for response
       const updatedCart = await Cart.findOne({ userId }).populate({
         path: "items.productId",
         select: "image title price salePrice",
       });
       
       const populateCartItems = updatedCart.items.map((item) => ({
         productId: item.productId ? item.productId._id : null,
         image: item.productId ? item.productId.image : null,
         title: item.productId ? item.productId.title : "Product not found",
         price: item.productId ? item.productId.price : null,
         salePrice: item.productId ? item.productId.salePrice : null,
         quantity: item.quantity,
       }));

       res.status(200).json({
         success: true,
         data: {
           ...updatedCart._doc,
           items: populateCartItems,
         },
       });
     } else {
       const populateCartItems = validItems.map((item) => ({
         productId: item.productId ? item.productId._id : null,
         image: item.productId ? item.productId.image : null,
         title: item.productId ? item.productId.title : "Product not found",
         price: item.productId ? item.productId.price : null,
         salePrice: item.productId ? item.productId.salePrice : null,
         quantity: item.quantity,
       }));

       res.status(200).json({
         success: true,
         data: {
           ...cart._doc,
           items: populateCartItems,
         },
       });
     }
   } catch (error) {
     console.log(error);
     res.status(500).json({
       success: false,
       message: error.message || "Error",
     });
   }
 };

const updateCartItemQty = async (req, res) => {
   try {
     const { userId, productId, quantity } = req.body;

     if (!userId || !productId || quantity <= 0) {
       return res.status(400).json({
         success: false,
         message: "Invalid data provided!",
       });
     }

     const cart = await Cart.findOneAndUpdate(
       { userId, "items.productId": productId },
       { $set: { "items.$.quantity": quantity } },
       { new: true }
     ).populate({
       path: "items.productId",
       select: "image title price salePrice",
     });

     if (!cart) {
       return res.status(404).json({
         success: false,
         message: "Cart not found or item not present!",
       });
     }

     const populateCartItems = cart.items.map((item) => ({
       productId: item.productId ? item.productId._id : null,
       image: item.productId ? item.productId.image : null,
       title: item.productId ? item.productId.title : "Product not found",
       price: item.productId ? item.productId.price : null,
       salePrice: item.productId ? item.productId.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         ...cart._doc,
         items: populateCartItems,
       },
     });
   } catch (error) {
     console.log(error);
     res.status(500).json({
       success: false,
       message: error.message || "Error",
     });
   }
 };

const deleteCartItem = async (req, res) => {
   try {
     const { userId, productId } = req.params;
     if (!userId || !productId) {
       return res.status(400).json({
         success: false,
         message: "Invalid data provided!",
       });
     }

     const cart = await Cart.findOneAndUpdate(
       { userId },
       { $pull: { items: { productId } } },
       { new: true }
     ).populate({
       path: "items.productId",
       select: "image title price salePrice",
     });

     if (!cart) {
       return res.status(404).json({
         success: false,
         message: "Cart not found!",
       });
     }

     const populateCartItems = cart.items.map((item) => ({
       productId: item.productId ? item.productId._id : null,
       image: item.productId ? item.productId.image : null,
       title: item.productId ? item.productId.title : "Product not found",
       price: item.productId ? item.productId.price : null,
       salePrice: item.productId ? item.productId.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         ...cart._doc,
         items: populateCartItems,
       },
     });
   } catch (error) {
     console.log(error);
     res.status(500).json({
       success: false,
       message: error.message || "Error",
     });
   }
 };

module.exports = {
  addToCart,
  updateCartItemQty,
  deleteCartItem,
  fetchCartItems,
};
