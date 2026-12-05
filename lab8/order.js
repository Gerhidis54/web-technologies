async function loadDishes() {
  const response = await fetch(
    "https://food-construct-lab8-api.onrender.com/labs/api/dishes",
  );
  const data = await response.json();
  return data;
}

async function init() {
  const m = await loadDishes();

  const savedIds = JSON.parse(localStorage.getItem("lab8Order") || "[]");

  const selectedDishes = m.filter((item) => savedIds.includes(item.id));

  console.log(selectedDishes);

  const template = document.querySelector("#foodbl");
  const container = document.querySelector(".order_container");
  const emptyMessage = document.querySelector(".empty-composition");

  emptyMessage.hidden = selectedDishes.length !== 0;

  function updateOrder() {
    const ids = JSON.parse(localStorage.getItem("lab8Order") || "[]");

    const dishes = m.filter((item) => ids.includes(item.id));

    const categories = ["soup", "main", "drink", "starter", "dessert"];

    for (const category of categories) {
      const dish = dishes.find((item) => item.category === category);

      const element = document.querySelector(`.order-${category}`);
      const heading = document.querySelector(`.${category}-heading`);

      heading.hidden = false;
      element.hidden = false;

      if (dish) {
        element.textContent = `${dish.name} - ${dish.price} ₽`;
      } else {
        element.textContent = category === "main" ? "Не выбрано" : "Не выбран";
      }
    }

    const total = dishes.reduce((sum, dish) => sum + dish.price, 0);

    document.querySelector(".order-empty").hidden = true;
    document.querySelector(".total-heading").hidden = false;
    document.querySelector(".order-total").hidden = false;
    document.querySelector(".order-total").textContent = `${total} ₽`;
  }

  updateOrder();

  function checkCombo() {
    const ids = JSON.parse(localStorage.getItem("lab8Order") || "[]");

    const dishes = m.filter((item) => ids.includes(item.id));

    const soup = dishes.some((item) => item.category === "soup");
    const main = dishes.some((item) => item.category === "main");
    const starter = dishes.some((item) => item.category === "starter");
    const drink = dishes.some((item) => item.category === "drink");

    return drink && (main || (soup && starter));
  }

  for (const dish of selectedDishes) {
    const foodcart = template.content.cloneNode(true);

    foodcart.querySelector("img").src = dish.image;
    foodcart.querySelector(".price").textContent = `${dish.price} ₽`;
    foodcart.querySelector(".name").textContent = dish.name;
    foodcart.querySelector(".weight").textContent = dish.count;
    foodcart.querySelector(".dish").dataset.id = dish.id;

    container.appendChild(foodcart);

    const card = container.lastElementChild;
    const button = card.querySelector("button");

    button.addEventListener("click", () => {
      const ids = JSON.parse(localStorage.getItem("lab8Order") || "[]");

      const newIds = ids.filter((id) => id !== dish.id);

      localStorage.setItem("lab8Order", JSON.stringify(newIds));

      card.remove();

      emptyMessage.hidden = newIds.length !== 0;

      updateOrder();
    });
  }

  const form = document.querySelector("form");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!checkCombo()) {
      alert("Состав заказа не соответствует доступным комбо.");
      return;
    }

    const ids = JSON.parse(localStorage.getItem("lab8Order") || "[]");

    const dishes = m.filter((item) => ids.includes(item.id));

    function getDishId(category) {
      const dish = dishes.find((item) => item.category === category);
      return dish ? dish.id : null;
    }

    const data = {
      full_name: document.querySelector("#name").value,
      email: document.querySelector("#email").value,
      subscribe: document.querySelector("#send_info").checked ? 1 : 0,
      phone: document.querySelector("#phone").value,
      delivery_address: document.querySelector("#address").value,
      delivery_type: document.querySelector("#specified_time").checked
        ? "by_time"
        : "now",
      delivery_time:
        document.querySelector("#specific_time_delivery").value || null,
      comment: document.querySelector("#comment").value,
      soup_id: getDishId("soup"),
      main_course_id: getDishId("main"),
      salad_id: getDishId("starter"),
      drink_id: getDishId("drink"),
      dessert_id: getDishId("dessert"),
    };
    const apiKey = prompt("Введите API Key");

    if (!apiKey) {
      alert("API Key не указан");
      return;
    }

    try {
      const response = await fetch(
        `https://food-construct-lab8-api.onrender.com/labs/api/orders?api_key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Ошибка оформления заказа");
      }

      localStorage.removeItem("lab8Order");

      alert("Заказ успешно оформлен!");
      window.location.href = "index.html";
    } catch (error) {
      alert(error.message);
    }
  });
}

init();
