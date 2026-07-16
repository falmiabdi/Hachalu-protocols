const prisma = require("../../lib/prisma");

const addToCart = async (req, res) => {
   try {
     const { userId, productId, quantity } = req.body;

     if (!userId || !productId || quantity <= 0) {
       return res.status(400).json({
         success: false,
         message: "Invalid data provided!",
       });
     }

     const product = await prisma.product.findUnique({ where: { id: Number(productId) } });

     if (!product) {
       return res.status(404).json({
         success: false,
         message: "Product not found",
       });
     }

     // Find or create cart
     let cart = await prisma.cart.findFirst({ where: { userId: Number(userId) } });
     if (!cart) {
       cart = await prisma.cart.create({
         data: { userId: Number(userId) },
       });
     }

     // Check if item already exists in cart
     const existingItem = await prisma.cartItem.findUnique({
       where: { cartId_productId: { cartId: cart.id, productId: Number(productId) } },
     });

     if (existingItem) {
       await prisma.cartItem.update({
         where: { id: existingItem.id },
         data: { quantity: existingItem.quantity + quantity },
       });
     } else {
       await prisma.cartItem.create({
         data: {
           cartId: cart.id,
           productId: Number(productId),
           quantity,
         },
       });
     }

     // Fetch full cart with product info
     const fullCart = await prisma.cart.findUnique({
       where: { id: cart.id },
       include: {
         items: {
           include: {
             product: {
               select: { id: true, image: true, title: true, price: true, salePrice: true },
             },
           },
         },
       },
     });

     const populateCartItems = fullCart.items.map((item) => ({
       productId: item.product ? item.product.id : null,
       image: item.product ? item.product.image : null,
       title: item.product ? item.product.title : "Product not found",
       price: item.product ? item.product.price : null,
       salePrice: item.product ? item.product.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         id: fullCart.id,
         userId: fullCart.userId,
         createdAt: fullCart.createdAt,
         updatedAt: fullCart.updatedAt,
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

     const cart = await prisma.cart.findFirst({
       where: { userId: Number(userId) },
       include: {
         items: {
           include: {
             product: {
               select: { id: true, image: true, title: true, price: true, salePrice: true },
             },
           },
         },
       },
     });

     if (!cart) {
       return res.status(200).json({
         success: true,
         data: {
           userId: Number(userId),
           items: [],
         },
       });
     }

     // Remove items where product no longer exists
     const validItems = cart.items.filter(
       (item) => item.product !== null
     );

     if (validItems.length < cart.items.length) {
       const invalidItemIds = cart.items
         .filter((item) => item.product === null)
         .map((item) => item.id);

       await prisma.cartItem.deleteMany({
         where: { id: { in: invalidItemIds } },
       });

       const updatedCart = await prisma.cart.findUnique({
         where: { id: cart.id },
         include: {
           items: {
             include: {
               product: {
                 select: { id: true, image: true, title: true, price: true, salePrice: true },
               },
             },
           },
         },
       });

       const populateCartItems = updatedCart.items.map((item) => ({
         productId: item.product ? item.product.id : null,
         image: item.product ? item.product.image : null,
         title: item.product ? item.product.title : "Product not found",
         price: item.product ? item.product.price : null,
         salePrice: item.product ? item.product.salePrice : null,
         quantity: item.quantity,
       }));

       res.status(200).json({
         success: true,
         data: {
           id: updatedCart.id,
           userId: updatedCart.userId,
           createdAt: updatedCart.createdAt,
           updatedAt: updatedCart.updatedAt,
           items: populateCartItems,
         },
       });
     } else {
       const populateCartItems = validItems.map((item) => ({
         productId: item.product ? item.product.id : null,
         image: item.product ? item.product.image : null,
         title: item.product ? item.product.title : "Product not found",
         price: item.product ? item.product.price : null,
         salePrice: item.product ? item.product.salePrice : null,
         quantity: item.quantity,
       }));

       res.status(200).json({
         success: true,
         data: {
           id: cart.id,
           userId: cart.userId,
           createdAt: cart.createdAt,
           updatedAt: cart.updatedAt,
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

     const cart = await prisma.cart.findFirst({
       where: { userId: Number(userId) },
       include: {
         items: {
           include: {
             product: {
               select: { id: true, image: true, title: true, price: true, salePrice: true },
             },
           },
         },
       },
     });

     if (!cart) {
       return res.status(404).json({
         success: false,
         message: "Cart not found or item not present!",
       });
     }

     const cartItem = cart.items.find(
       (item) => item.productId === Number(productId)
     );

     if (!cartItem) {
       return res.status(404).json({
         success: false,
         message: "Cart not found or item not present!",
       });
     }

     await prisma.cartItem.update({
       where: { id: cartItem.id },
       data: { quantity },
     });

     // Re-fetch the cart with product info
     const updatedCart = await prisma.cart.findUnique({
       where: { id: cart.id },
       include: {
         items: {
           include: {
             product: {
               select: { id: true, image: true, title: true, price: true, salePrice: true },
             },
           },
         },
       },
     });

     const populateCartItems = updatedCart.items.map((item) => ({
       productId: item.product ? item.product.id : null,
       image: item.product ? item.product.image : null,
       title: item.product ? item.product.title : "Product not found",
       price: item.product ? item.product.price : null,
       salePrice: item.product ? item.product.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         id: updatedCart.id,
         userId: updatedCart.userId,
         createdAt: updatedCart.createdAt,
         updatedAt: updatedCart.updatedAt,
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

     const cart = await prisma.cart.findFirst({
       where: { userId: Number(userId) },
     });

     if (!cart) {
       return res.status(404).json({
         success: false,
         message: "Cart not found!",
       });
     }

     // Delete the specific cart item
     await prisma.cartItem.deleteMany({
       where: {
         cartId: cart.id,
         productId: Number(productId),
       },
     });

     // Re-fetch with product info
     const updatedCart = await prisma.cart.findUnique({
       where: { id: cart.id },
       include: {
         items: {
           include: {
             product: {
               select: { id: true, image: true, title: true, price: true, salePrice: true },
             },
           },
         },
       },
     });

     const populateCartItems = updatedCart.items.map((item) => ({
       productId: item.product ? item.product.id : null,
       image: item.product ? item.product.image : null,
       title: item.product ? item.product.title : "Product not found",
       price: item.product ? item.product.price : null,
       salePrice: item.product ? item.product.salePrice : null,
       quantity: item.quantity,
     }));

     res.status(200).json({
       success: true,
       data: {
         id: updatedCart.id,
         userId: updatedCart.userId,
         createdAt: updatedCart.createdAt,
         updatedAt: updatedCart.updatedAt,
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
