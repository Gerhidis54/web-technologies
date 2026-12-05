async function loadDishes() {
  const response = await fetch(
    "https://food-construct-lab8-api.onrender.com/labs/api/dishes",
  );
  const data = await response.json();
  return data;
}

async function init() {
  const m = await loadDishes();

  console.log(m);

  m.sort((a, b) => a.name.localeCompare(b.name, "ru"));

  const template = document.querySelector("#foodbl");
  const templateContent = template.content;

  const soupsContainer = document.querySelector(".soup_container");
  const mainContainer = document.querySelector(".main_container");
  const drinkContainer = document.querySelector(".drink_container");
  const starterContainer = document.querySelector(".starter_container");
  const dessertContainer = document.querySelector(".dessert_container");

  for (let index = 0; index < m.length; index++) {
    const foodcart = templateContent.cloneNode(true);
    const { keyword, name, price, image, count, category, kind } = m[index];
    foodcart.querySelector("img").src = image;
    foodcart.querySelector(".price").textContent = `${price} ₽`;
    foodcart.querySelector(".name").textContent = name;
    foodcart.querySelector(".weight").textContent = count;
    foodcart.querySelector(".dish").dataset.dish = keyword;
    foodcart.querySelector(".dish").dataset.kind = kind;
    if (category === "soup") {
      soupsContainer.appendChild(foodcart);
    }
    if (category === "main") {
      mainContainer.appendChild(foodcart);
    }
    if (category === "drink") {
      drinkContainer.appendChild(foodcart);
    }
    if (category === "starter") {
      starterContainer.appendChild(foodcart);
    }
    if (category === "dessert") {
      dessertContainer.appendChild(foodcart);
    }
  }

  const order = {
    soup: null,
    main: null,
    drink: null,
    starter: null,
    dessert: null,
  };

  const filterButtons = document.querySelectorAll(".filters button");
  const buttons = document.querySelectorAll(".dish button");
  const checkoutPanel = document.querySelector(".checkout-panel");
  const checkoutTotal = document.querySelector(".checkout-total");
  const checkoutLink = document.querySelector(".checkout-link");

  for (const button of filterButtons) {
    button.addEventListener("click", () => {
      const section = button.parentElement;
      const cards = section.nextElementSibling.querySelectorAll(".dish");
      const kind = button.dataset.kind;

      const wasActive = button.classList.contains("active");

      section.querySelectorAll("button").forEach((item) => {
        item.classList.remove("active");
      });

      if (!wasActive) {
        button.classList.add("active");
      }

      cards.forEach((card) => {
        if (wasActive) {
          card.hidden = false;
        } else {
          card.hidden = card.dataset.kind !== kind;
        }
      });

      console.log("Выбран фильтр:", kind);
    });
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const card = button.closest(".dish");
      const container = card.parentElement;
      const dish = m.find((item) => item.keyword === card.dataset.dish);

      order[dish.category] = dish;

      const selectedIds = Object.values(order)
        .filter((item) => item !== null)
        .map((item) => item.id);

      localStorage.setItem("lab8Order", JSON.stringify(selectedIds));

      container.querySelectorAll(".selected").forEach((item) => {
        item.classList.remove("selected");
      });

      card.classList.add("selected");

      const soupPrice = order.soup ? order.soup.price : 0;
      const mainPrice = order.main ? order.main.price : 0;
      const drinkPrice = order.drink ? order.drink.price : 0;
      const starterPrice = order.starter ? order.starter.price : 0;
      const dessertPrice = order.dessert ? order.dessert.price : 0;

      const totalPrice =
        soupPrice + mainPrice + drinkPrice + starterPrice + dessertPrice;

      checkoutTotal.textContent = `${totalPrice} ₽`;

      checkoutPanel.hidden = selectedIds.length === 0;

      const validCombo =
        order.drink && (order.main || (order.soup && order.starter));

      if (validCombo) {
        checkoutLink.href = "order.html";
        checkoutLink.classList.remove("disabled");
      } else {
        checkoutLink.removeAttribute("href");
        checkoutLink.classList.add("disabled");
      }

      console.log(totalPrice);
    });
  }

  const savedIds = JSON.parse(localStorage.getItem("lab8Order") || "[]");

  for (const id of savedIds) {
    const dish = m.find((item) => item.id === id);

    if (dish) {
      const card = document.querySelector(`[data-dish="${dish.keyword}"]`);

      if (card) {
        card.querySelector("button").click();
      }
    }
  }

  console.log(buttons.length);
}

init();
