import OpenAI from "openai";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
    const { admin } = await authenticate.admin(request);

    const formData = await request.formData();
    const question = formData.get("question") || "";
    console.log("Received question:", question);

    // ✅ Fetch Shopify products (max 250)
    const response = await admin.graphql(`
    {
      products(first: 250) {
        edges {
          node {
            id
            status
          }
        }
      }
    }
  `);

    const data = await response.json();
    const products = data.data.products.edges;

    // ✅ Counts
    const totalProducts = products.length;

    const activeProducts = products.filter(
        (p) => p.node.status === "ACTIVE"
    ).length;

    const draftProducts = products.filter(
        (p) => p.node.status === "DRAFT"
    ).length;

    const inactiveProducts = products.filter(
        (p) => p.node.status === "ARCHIVED"
    ).length;

    // ✅ Shop name
    const shopres = await admin.graphql(`
    {
      shop {
        name
      }
    }
  `);

    const shopData = await shopres.json();
    const shopName = shopData.data.shop.name;

    const ordersRes = await admin.graphql(`
        {
        orders(first: 50, query: "created_at:>=${new Date().toISOString().split("T")[0]}") {
            edges {
            node {
                totalPriceSet {
                shopMoney {
                    amount
                }
                }
            }
            }
        }
        }
    `);

    const ordersData = await ordersRes.json();
    const orders = ordersData.data.orders.edges;

    // ✅ Calculate total sales
    const totalSales = orders.reduce((sum, order) => {
        return sum + parseFloat(order.node.totalPriceSet.shopMoney.amount);
    }, 0);

    const totalOrders = orders.length;

    const customerRes = await admin.graphql(`
        {
            customers(first: 250) {
            edges {
                node {
                id
                }
            }
            }
        }
    `);

    const customerData = await customerRes.json();
    const totalCustomers = customerData.data.customers.edges.length;

    let answer = "";

    const q = question.toLowerCase().trim();
    const words = q.split(/\s+/); // 🔥 better matching

    if (q.includes("store name")) {
        answer = `✨ Your store name is ${shopName}`;
    }
    else if (
        words.includes("product") ||
        words.includes("products") ||
        words.includes("draft") ||
        words.includes("inactive") ||
        words.includes("archived") ||
        words.includes("active")
    ) {

        // ✅ Safe keyword detection (NO substring bugs)
        const isDraft = words.includes("draft");
        const isInactive = words.includes("inactive") || words.includes("archived");
        const isActive = words.includes("active"); // safe now
        const isTotal =
            words.includes("total") ||
            words.includes("all") ||
            words.includes("number");

        // ✅ Logic (order matters)
        if (isDraft && isInactive) {
            answer = `You have ${draftProducts} draft and ${inactiveProducts} inactive products`;

        } else if (isInactive && isTotal) {
            answer = `You have ${inactiveProducts} inactive products`;

        } else if (isActive && isTotal) {
            answer = `You have ${activeProducts} active products`;

        } else if (isDraft && isTotal) {
            answer = `You have ${draftProducts} draft products`;

        } else if (isInactive) {
            answer = `You have ${inactiveProducts} inactive products`;

        } else if (isActive) {
            answer = `You have ${activeProducts} active products`;

        } else if (isDraft) {
            answer = `You have ${draftProducts} draft products`;

        } else if (isTotal) {
            answer = `You have ${totalProducts} total products`;

        } else {
            answer = `You have ${totalProducts} products (Active: ${activeProducts}, Draft: ${draftProducts}, Inactive: ${inactiveProducts})`;
        }
    }
    else if (
        q.includes("sale") ||
        q.includes("revenue") ||
        q.includes("order")
    ) {
        answer = `📊 Today's sales:
  
        - Total Orders: ${totalOrders}
        - Total Revenue: ₹${totalSales.toFixed(2)}
        `;
    } else if (q.includes("customer")) {
        answer = `👥 You have ${totalCustomers} customers in your store`;
    }
    else {
        answer = "Sorry, I didn’t understand your question";
    }

    return new Response(JSON.stringify({ answer }), {
        headers: { "Content-Type": "application/json" },
    });
};