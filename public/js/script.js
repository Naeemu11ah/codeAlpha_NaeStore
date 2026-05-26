// script.js - Handles cart operations and form validation for NaeStore
(() => {
  "use strict";
  const cartStorage = {
    key: "naeStoreCart",
    getCart() {
      try {
        const raw = localStorage.getItem(this.key);
        return raw ? JSON.parse(raw) : [];
      } catch (error) {
        console.error("Error reading cart from localStorage", error);
        return [];
      }
    },
    saveCart(items) {
      localStorage.setItem(this.key, JSON.stringify(items));
    },
    getItemCount() {
      return this.getCart().reduce((count, item) => count + item.quantity, 0);
    },
    addToCart(product) {
      const cart = this.getCart();
      const existing = cart.find((item) => item.id === product.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }
      this.saveCart(cart);
    },
    updateQuantity(productId, quantity) {
      const cart = this.getCart();
      const product = cart.find((item) => item.id === productId);
      if (!product) return;
      product.quantity = Math.max(1, quantity);
      this.saveCart(cart);
    },
    removeItem(productId) {
      const cart = this.getCart().filter((item) => item.id !== productId);
      this.saveCart(cart);
    },
    getTotal() {
      return this.getCart().reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
    },
  };

  const formatCurrency = (value) => {
    if (typeof value !== "number") return value;
    return `Rs.${value.toLocaleString("en-IN")}`;
  };

  const updateCartCount = () => {
    const badges = document.querySelectorAll(".cart-count-badge");
    if (!badges || badges.length === 0) return;
    const count = cartStorage.getItemCount();
    badges.forEach((badge) => {
      badge.textContent = count;
    });
  };

  const setupAddToCart = () => {
    const addButton = document.getElementById("add-to-cart-btn");
    const productDataElement = document.getElementById("product-data");
    if (!addButton || !productDataElement) return;

    let product;
    try {
      product = JSON.parse(productDataElement.textContent);
    } catch (error) {
      console.error("Unable to read product data", error);
      return;
    }

    addButton.addEventListener("click", () => {
      cartStorage.addToCart(product);
      updateCartCount();
      window.location.href = "/cart";
    });
  };

  const renderCart = () => {
    const itemsContainer = document.getElementById("cart-items");
    const summaryContainer = document.getElementById("cart-summary");
    const emptyMessage = document.getElementById("cart-empty");
    if (!itemsContainer || !summaryContainer || !emptyMessage) return;

    const cart = cartStorage.getCart();
    if (cart.length === 0) {
      emptyMessage.style.display = "block";
      itemsContainer.innerHTML = "";
      summaryContainer.innerHTML = "";
      return;
    }

    emptyMessage.style.display = "none";

    itemsContainer.innerHTML = cart
      .map((item) => {
        return `
          <div class="card mb-3 p-3 cart-item-card">
            <div class="row align-items-center gx-3 gy-3">
              <div class="col-12 col-md-2">
                <img src="${item.imageUrl}" alt="${item.name}" class="img-fluid rounded" />
              </div>
              <div class="col-12 col-md-4">
                <h5 class="mb-1">${item.name}</h5>
                <p class="mb-1 text-muted text-capitalize">${item.category}</p>
                <p class="mb-0 fw-semibold">${formatCurrency(item.price)} each</p>
              </div>
              <div class="col-12 col-md-3 d-flex align-items-center justify-content-center">
                <div class="btn-group w-100 justify-content-center" role="group" aria-label="Quantity controls">
                  <button type="button" class="btn btn-outline-secondary btn-sm cart-qty-decrease" data-product-id="${item.id}">-</button>
                  <button type="button" class="btn btn-outline-secondary btn-sm disabled" aria-disabled="true">${item.quantity}</button>
                  <button type="button" class="btn btn-outline-secondary btn-sm cart-qty-increase" data-product-id="${item.id}">+</button>
                </div>
              </div>
              <div class="col-12 col-md-3 text-end mt-3 mt-md-0">
                <p class="mb-2 fw-semibold">${formatCurrency(item.price * item.quantity)}</p>
                <button class="btn btn-danger btn-sm cart-remove-item" data-product-id="${item.id}">Remove</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    summaryContainer.innerHTML = `
      <div class="card p-3 border-secondary">
      <div class="d-flex justify-content-between align-items-center marker:>
        <h4 class="m-0">Total amount</h4>
        <p class="m-0"><strong>${formatCurrency(cartStorage.getTotal())}</strong></p>
      </div>
        <hr />
      <p class="mb-1">Items: <strong>${cart.reduce((count, item) => count + item.quantity, 0)}</strong></p> 
      <button class="btn btn-secondary w-100 mt-3" id="checkout-btn">Place Order</button>
      </div>
    `;

    itemsContainer.querySelectorAll(".cart-remove-item").forEach((button) => {
      button.addEventListener("click", (event) => {
        const productId = event.currentTarget.dataset.productId;
        cartStorage.removeItem(productId);
        updateCartCount();
        renderCart();
      });
    });

    itemsContainer.querySelectorAll(".cart-qty-increase").forEach((button) => {
      button.addEventListener("click", (event) => {
        const productId = event.currentTarget.dataset.productId;
        const item = cart.find((entry) => entry.id === productId);
        if (!item) return;
        cartStorage.updateQuantity(productId, item.quantity + 1);
        updateCartCount();
        renderCart();
      });
    });

    itemsContainer.querySelectorAll(".cart-qty-decrease").forEach((button) => {
      button.addEventListener("click", (event) => {
        const productId = event.currentTarget.dataset.productId;
        const item = cart.find((entry) => entry.id === productId);
        if (!item) return;
        if (item.quantity > 1) {
          cartStorage.updateQuantity(productId, item.quantity - 1);
        } else {
          cartStorage.removeItem(productId);
        }
        updateCartCount();
        renderCart();
      });
    });
    setupCheckout();
  };

  const setupCheckout = () => {
    const checkoutButton = document.getElementById("checkout-btn");
    if (!checkoutButton) return;

    checkoutButton.addEventListener("click", async () => {
      const cart = cartStorage.getCart();
      if (cart.length === 0) return;

      try {
        const response = await fetch("/order/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ items: cart }),
          credentials: "same-origin",
        });

        if (response.redirected) {
          if (response.url.includes("/login")) {
            alert("Please login to proceed");
            window.location.href = "/login";
            return;
          }
          window.location.href = response.url;
          return;
        }

        const result = await response.json();
        if (!response.ok) {
          alert(result.error || "Unable to place order.");
          return;
        }

        cartStorage.saveCart([]);
        updateCartCount();
        window.location.href = result.redirect || "/order";
      } catch (error) {
        console.error("Checkout failed", error);
        alert("Unable to place order. Please try again.");
      }
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    const forms = document.querySelectorAll(".needs-validation");
    Array.from(forms).forEach((form) => {
      form.addEventListener(
        "submit",
        (event) => {
          if (!form.checkValidity()) {
            event.preventDefault();
            event.stopPropagation();
          }
          form.classList.add("was-validated");
        },
        false,
      );
    });

    updateCartCount();
    setupAddToCart();
    renderCart();
  });
})();
