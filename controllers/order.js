const Order = require("../models/order");
const Product = require("../models/product");
const calculatePrice = (product) => {
  if (!product) return 0;
  return product.discount && product.discount !== 0
    ? product.price - product.discount
    : product.price;
};

module.exports.renderOrdersPage = async (req, res) => {
  const buyerId = req.user._id;

  const placedOrders = await Order.find({ buyer: buyerId })
    .populate("buyer")
    .populate("items.product")
    .populate("items.seller")
    .sort({ createdAt: -1 });

  const receivedOrders = await Order.find({ "items.seller": buyerId })
    .populate("buyer")
    .populate("items.product")
    .populate("items.seller")
    .sort({ createdAt: -1 });

  const receivedInProgressCount = receivedOrders.reduce((count, order) => {
    if (order.status !== "in-progress") return count;
    if (
      order.items.some(
        (item) => item.seller && String(item.seller._id) === String(buyerId),
      )
    ) {
      return count + 1;
    }
    return count;
  }, 0);

  res.render("orders/allOrders", {
    placedOrders,
    receivedOrders,
    receivedInProgressCount,
  });
};

module.exports.placeSingleOrder = async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findById(productId).populate("owner");
  if (!product) {
    req.flash("error", "Product not found.");
    return res.redirect("/product");
  }

  if (product.stock <= 0) {
    req.flash("error", "This product is out of stock.");
    return res.redirect(`/product/${productId}`);
  }

  const qty = Math.max(1, Number(quantity) || 1);
  if (product.stock < qty) {
    req.flash("error", "Not enough stock available.");
    return res.redirect(`/product/${productId}`);
  }

  const price = calculatePrice(product);
  const orderData = {
    buyer: req.user._id,
    items: [
      {
        product: product._id,
        quantity: qty,
        price,
        seller: product.owner,
      },
    ],
    totalPrice: price * qty,
  };

  await Order.create(orderData);
  product.stock = product.stock - qty;
  await product.save();

  req.flash("success", "Order placed successfully.");
  res.redirect("/order");
};

module.exports.placeCartOrder = async (req, res) => {
  const cartItems = Array.isArray(req.body.items) ? req.body.items : [];
  if (cartItems.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }

  const productIds = cartItems.map((item) => item.id);
  const products = await Product.find({ _id: { $in: productIds } }).populate(
    "owner",
  );
  const productsById = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  const orderItems = [];
  let totalPrice = 0;

  for (const cartItem of cartItems) {
    const product = productsById.get(String(cartItem.id));
    if (!product) {
      return res
        .status(400)
        .json({ error: "One or more products in the cart are unavailable." });
    }

    const quantity = Math.max(1, Number(cartItem.quantity) || 1);
    if (product.stock < quantity) {
      return res
        .status(400)
        .json({ error: `Not enough stock for ${product.name}.` });
    }

    const price = calculatePrice(product);
    orderItems.push({
      product: product._id,
      quantity,
      price,
      seller: product.owner,
    });
    totalPrice += price * quantity;
  }

  const newOrder = await Order.create({
    buyer: req.user._id,
    items: orderItems,
    totalPrice,
  });

  const bulkUpdates = products.map((product) => {
    const cartItem = cartItems.find((item) => item.id === String(product._id));
    if (cartItem) {
      product.stock = Math.max(0, product.stock - Number(cartItem.quantity));
      return product.save();
    }
    return null;
  });

  await Promise.all(bulkUpdates);

  return res
    .status(200)
    .json({ redirect: "/order", orderId: newOrder._id.toString() });
};

module.exports.updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;
  const order = await Order.findById(id)
    .populate("items.seller")
    .populate("buyer");

  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  const currentUserId = String(req.user._id);
  const isBuyer = String(order.buyer._id) === currentUserId;
  const isSeller = order.items.some(
    (item) => item.seller && String(item.seller._id) === currentUserId,
  );

  if (action === "cancel") {
    if (!isBuyer && !isSeller) {
      return res
        .status(403)
        .json({ error: "You are not authorized to cancel this order." });
    }
    if (order.status !== "in-progress") {
      return res
        .status(400)
        .json({ error: "Only in-progress orders can be cancelled." });
    }
    order.status = "cancelled";
    await order.save();
    return res.status(200).json({ message: "Order cancelled." });
  }

  if (action === "complete") {
    if (!isSeller) {
      return res
        .status(403)
        .json({ error: "Only the seller can mark this order as completed." });
    }
    if (order.status !== "in-progress") {
      return res
        .status(400)
        .json({ error: "Only in-progress orders can be completed." });
    }
    order.status = "completed";
    await order.save();
    return res.status(200).json({ message: "Order marked as completed." });
  }

  return res.status(400).json({ error: "Unknown action." });
};
