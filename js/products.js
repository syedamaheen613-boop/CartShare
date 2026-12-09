/* =========================================================
   products.js – product catalog
   Photos: Grocery Store Dataset by Marcus Klasson (MIT License)
   https://github.com/marcusklasson/GroceryStoreDataset
   ========================================================= */
const CATEGORIES = [
  { id: "all",        label: "All items" },
  { id: "fruits",     label: "Fruits" },
  { id: "vegetables", label: "Vegetables" },
  { id: "dairy",      label: "Dairy" },
  { id: "drinks",     label: "Juices" }
];

const PRODUCTS = [
  { id: "banana", name: "Bananas", unit: "1 bunch", price: 1.99, category: "fruits" },
  { id: "apple-red", name: "Red Apples", unit: "1 kg", price: 3.49, category: "fruits" },
  { id: "apple-green", name: "Green Apples", unit: "1 kg", price: 3.79, category: "fruits" },
  { id: "avocado", name: "Avocado", unit: "each", price: 1.49, category: "fruits" },
  { id: "orange", name: "Oranges", unit: "1 kg", price: 2.99, category: "fruits" },
  { id: "lemon", name: "Lemons", unit: "pack of 4", price: 1.89, category: "fruits" },
  { id: "kiwi", name: "Kiwi", unit: "pack of 6", price: 2.49, category: "fruits" },
  { id: "mango", name: "Mango", unit: "each", price: 1.79, category: "fruits" },
  { id: "pineapple", name: "Pineapple", unit: "each", price: 3.29, category: "fruits" },
  { id: "watermelon", name: "Watermelon", unit: "each", price: 5.99, category: "fruits" },
  { id: "pear", name: "Pears", unit: "1 kg", price: 3.19, category: "fruits" },
  { id: "pomegranate", name: "Pomegranate", unit: "each", price: 2.29, category: "fruits" },

  { id: "carrot", name: "Carrots", unit: "1 kg", price: 1.49, category: "vegetables" },
  { id: "tomato", name: "Tomatoes", unit: "500 g", price: 2.29, category: "vegetables" },
  { id: "cucumber", name: "Cucumber", unit: "each", price: 0.99, category: "vegetables" },
  { id: "onion", name: "Onions", unit: "1 kg", price: 1.69, category: "vegetables" },
  { id: "potato", name: "Potatoes", unit: "2 kg", price: 2.99, category: "vegetables" },
  { id: "sweet-potato", name: "Sweet Potatoes", unit: "1 kg", price: 2.79, category: "vegetables" },
  { id: "bell-pepper", name: "Red Bell Pepper", unit: "each", price: 1.29, category: "vegetables" },
  { id: "mushroom", name: "Mushrooms", unit: "250 g", price: 2.49, category: "vegetables" },
  { id: "garlic", name: "Garlic", unit: "pack of 3", price: 1.19, category: "vegetables" },
  { id: "ginger", name: "Ginger", unit: "200 g", price: 1.39, category: "vegetables" },
  { id: "cabbage", name: "Cabbage", unit: "each", price: 1.59, category: "vegetables" },
  { id: "zucchini", name: "Zucchini", unit: "each", price: 1.09, category: "vegetables" },

  { id: "milk", name: "Whole Milk", unit: "1 L", price: 1.49, category: "dairy" },
  { id: "yoghurt", name: "Natural Yoghurt", unit: "1 kg", price: 2.69, category: "dairy" },
  { id: "yoghurt-strawberry", name: "Strawberry Yoghurt", unit: "1 L", price: 2.89, category: "dairy" },
  { id: "sour-cream", name: "Sour Cream", unit: "300 ml", price: 1.99, category: "dairy" },
  { id: "oat-milk", name: "Oat Milk", unit: "1 L", price: 2.49, category: "dairy" },
  { id: "soy-milk", name: "Soy Milk", unit: "1 L", price: 2.29, category: "dairy" },

  { id: "oj", name: "Orange Juice", unit: "1 L", price: 3.49, category: "drinks" },
  { id: "apple-juice", name: "Apple Juice", unit: "1 L", price: 3.29, category: "drinks" },
  { id: "mandarin-juice", name: "Mandarin Juice", unit: "1 L", price: 3.59, category: "drinks" },
  { id: "grapefruit-juice", name: "Grapefruit Juice", unit: "1 L", price: 2.99, category: "drinks" }
];

/** Image path for a product */
const productImg = p => `assets/img/products/${p.id}.jpg`;

/** Quick lookup by id */
const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
