const BASE_URL = 'http://localhost:4000/api';

async function testBackend() {
  try {
    console.log("1. Adding Product...");
    const product = {
      name: "Test Lipstick",
      barcode: "999888",
      price: 2000,
      cost_price: 1000,
      quantity: 50,
      category: "Makeup"
    };
    
    let res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product)
    });
    
    // 409 is expected if it already exists from previous partial run, so we handle it
    if (!res.ok && res.status !== 409) throw new Error(`Add Product failed: ${res.status}`);
    console.log("✅ Product Added (or existed)");

    console.log("2. Fetching Product...");
    res = await fetch(`${BASE_URL}/products/999888`);
    if (!res.ok) throw new Error("Fetch failed");
    const prodData = await res.json();
    console.log("✅ Product Fetched:", prodData.name, "Qty:", prodData.quantity);

    console.log("3. Doing Checkout (SELL 2 items)...");
    const checkoutData = {
      type: "SELL",
      items: [
        { productId: prodData.id, name: prodData.name, quantity: 2, price: 2000 }
      ]
    };
    res = await fetch(`${BASE_URL}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(checkoutData)
    });
    if (!res.ok) throw new Error("Checkout failed");
    const checkoutRes = await res.json();
    console.log("✅ Checkout Done. Trans ID:", checkoutRes.transactionId);

    console.log("4. Verifying Ledger...");
    res = await fetch(`${BASE_URL}/transactions`);
    const ledger = await res.json();
    const lastTrans = ledger[0]; 
    console.log("✅ Ledger contains:", ledger.length, "transactions. Last Total:", lastTrans ? lastTrans.total_amount : 0);

    console.log("5. Verifying Stock Update...");
    res = await fetch(`${BASE_URL}/products/999888`);
    const updatedProd = await res.json();
    console.log("✅ Updated Stock:", updatedProd.quantity, "(Should be less than before)");

  } catch (err) {
    console.error("❌ Test Failed:", err.message);
  }
}

testBackend();
