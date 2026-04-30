const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const app = express();

app.use(bodyParser.json());

// DB SETUP
const db = new sqlite3.Database(":memory:");

db.serialize(() => {
  db.run(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT)`);
  db.run(`CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER)`);
  db.run(`CREATE TABLE orders (id INTEGER PRIMARY KEY, userId INTEGER, items TEXT)`);

  db.run(`INSERT INTO users (username,password,role) VALUES ('admin','123','admin')`);
});

// AUTH
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  db.get(
    `SELECT * FROM users WHERE username=? AND password=?`,
    [username, password],
    (err, user) => {
      if (user) res.json(user);
      else res.status(401).send("Invalid");
    }
  );
});

// PRODUCTS
app.get("/products", (req, res) => {
  db.all(`SELECT * FROM products`, (err, rows) => {
    res.json(rows);
  });
});

app.post("/products", (req, res) => {
  const { name, price } = req.body;
  db.run(`INSERT INTO products (name,price) VALUES (?,?)`, [name, price]);
  res.send("Added");
});

// ORDERS
app.post("/order", (req, res) => {
  const { userId, items } = req.body;
  db.run(`INSERT INTO orders (userId,items) VALUES (?,?)`, [
    userId,
    JSON.stringify(items),
  ]);
  res.send("Order placed");
});

// FRONTEND (served inline)
app.get("/", (req, res) => {
  res.send(`
  <html>
  <body style="font-family:Arial;max-width:600px;margin:auto">
  
  <h2>Login</h2>
  <input id="user" placeholder="username"><br>
  <input id="pass" placeholder="password"><br>
  <button onclick="login()">Login</button>

  <div id="app" style="display:none">
    <h2>Products</h2>
    <div id="products"></div>

    <h3>Add Product (Admin)</h3>
    <input id="pname" placeholder="name">
    <input id="pprice" placeholder="price">
    <button onclick="addProduct()">Add</button>

    <h2>Cart</h2>
    <div id="cart"></div>
    <button onclick="checkout()">Checkout</button>
  </div>

<script>
let user = null;
let cart = [];

async function login() {
  let res = await fetch('/login',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      username:userInput.value,
      password:pass.value
    })
  });

  if(res.ok){
    user = await res.json();
    document.getElementById('app').style.display='block';
    loadProducts();
  } else alert("Login failed");
}

async function loadProducts(){
  let res = await fetch('/products');
  let data = await res.json();

  let html="";
  data.forEach(p=>{
    html += \`
      <div>
        \${p.name} - ₹\${p.price}
        <button onclick="addToCart(\${p.id},'\${p.name}',\${p.price})">Add</button>
      </div>\`;
  });

  document.getElementById("products").innerHTML = html;
}

function addToCart(id,name,price){
  cart.push({id,name,price});
  renderCart();
}

function renderCart(){
  let html="";
  cart.forEach(c=>{
    html += \`<div>\${c.name} - ₹\${c.price}</div>\`;
  });
  document.getElementById("cart").innerHTML = html;
}

async function checkout(){
  await fetch('/order',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      userId:user.id,
      items:cart
    })
  });
  alert("Order placed!");
  cart=[];
  renderCart();
}

async function addProduct(){
  if(user.role !== 'admin'){
    alert("Admin only");
    return;
  }

  await fetch('/products',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      name:pname.value,
      price:pprice.value
    })
  });

  loadProducts();
}
</script>

  </body>
  </html>
  `);
});

// START SERVER
app.listen(3000, () => console.log("Running on http://localhost:3000"));