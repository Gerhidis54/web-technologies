const API_URL = "https://food-construct-lab9-api.onrender.com/labs/api";

const apiKey = prompt("Введите API Key");

async function loadOrders() {
  const response = await fetch(
    `${API_URL}/orders?api_key=${encodeURIComponent(apiKey)}`,
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
}

async function loadDishes() {
  const response = await fetch(`${API_URL}/dishes`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error("Ошибка загрузки блюд");
  }

  return data;
}

function getOrderDishes(order, dishes) {
  const ids = [
    order.soup_id,
    order.main_course_id,
    order.salad_id,
    order.drink_id,
    order.dessert_id,
  ];

  return ids
    .map((id) => dishes.find((dish) => dish.id === id))
    .filter((dish) => dish !== undefined);
}

function getOrderTotal(order, dishes) {
  const selectedDishes = getOrderDishes(order, dishes);

  return selectedDishes.reduce((sum, dish) => sum + dish.price, 0);
}

function renderOrders(orders, dishes) {
  const container = document.querySelector("#orders-list");

  container.innerHTML = "";

  orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  orders.forEach((order, index) => {
    const selectedDishes = getOrderDishes(order, dishes);

    const composition = selectedDishes.map((dish) => dish.name).join(", ");

    const total = getOrderTotal(order, dishes);

    const date = new Date(order.created_at)
      .toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
      .replace(",", "");

    const delivery =
      order.delivery_type === "by_time"
        ? order.delivery_time
        : "Как можно скорее (с 7:00 до 23:00)";

    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${date}</td>
      <td>${composition}</td>
      <td>${total} ₽</td>
      <td>${delivery}</td>
      <td>
        <button type="button" class="details-btn"
            data-id="${order.id}" title="Подробнее" aria-label="Подробнее">
            <i class="bi bi-eye"></i>
        </button>

        <button type="button" class="edit-btn"
            data-id="${order.id}" title="Редактирование" aria-label="Редактирование">
            <i class="bi bi-pencil"></i>
        </button>

        <button type="button" class="delete-btn"
            data-id="${order.id}" title="Удаление" aria-label="Удаление">
            <i class="bi bi-trash"></i>
        </button>
      </td>
    `;

    container.appendChild(row);
  });
}

function initModals() {
  const modals = document.querySelectorAll(".order-modal");

  modals.forEach((modal) => {
    const buttons = modal.querySelectorAll(".modal-close, .modal-cancel");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        modal.close();
      });
    });
  });
}

async function loadOrder(orderId) {
  const response = await fetch(
    `${API_URL}/orders/${orderId}?api_key=${encodeURIComponent(apiKey)}`,
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
}

function showOrderDetails(order, dishes) {
  const selectedDishes = getOrderDishes(order, dishes);
  const total = getOrderTotal(order, dishes);

  const date = new Date(order.created_at).toLocaleString("ru-RU");

  const delivery =
    order.delivery_type === "by_time"
      ? order.delivery_time
      : "Как можно скорее (с 7:00 до 23:00)";

  const content = document.querySelector("#details-content");

  content.innerHTML = "";

  function addText(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    content.appendChild(element);
  }

  function addRow(label, value) {
    const row = document.createElement("div");
    row.className = "details-row";

    const name = document.createElement("span");
    name.textContent = label;

    const text = document.createElement("span");
    text.textContent = value;

    row.append(name, text);
    content.appendChild(row);
  }

  addRow("Дата оформления", date);

  addText("h4", "Доставка");

  addRow("Имя получателя", order.full_name);
  addRow("Адрес доставки", order.delivery_address);
  addRow("Время доставки", delivery);
  addRow("Телефон", order.phone);
  addRow("Email", order.email);

  addText("h4", "Комментарий");
  addText("p", order.comment || "Нет комментария");

  addText("h4", "Состав заказа");

  const categories = {
    soup: "Суп",
    main: "Главное блюдо",
    starter: "Салат или стартер",
    drink: "Напиток",
    dessert: "Десерт",
  };

  selectedDishes.forEach((dish) => {
    addRow(categories[dish.category], `${dish.name} (${dish.price} ₽)`);
  });

  addText("h4", `Стоимость: ${total} ₽`);

  document.querySelector("#details-modal").showModal();
}

function showEditOrder(order, dishes) {
  const modal = document.querySelector("#edit-modal");

  modal.dataset.id = order.id;

  document.querySelector("#edit-date").textContent = new Date(
    order.created_at,
  ).toLocaleString("ru-RU");

  document.querySelector("#edit-name").value = order.full_name;

  document.querySelector("#edit-address").value = order.delivery_address;

  document.querySelector("#edit-phone").value = order.phone;

  document.querySelector("#edit-email").value = order.email;

  document.querySelector("#edit-time").value = order.delivery_time || "";

  document.querySelector("#edit-comment").value = order.comment || "";

  document.querySelector(
    `input[name="edit-delivery"][value="${order.delivery_type}"]`,
  ).checked = true;

  const composition = document.querySelector("#edit-composition");

  composition.innerHTML = "";

  const categories = {
    soup: "Суп",
    main: "Главное блюдо",
    starter: "Салат или стартер",
    drink: "Напиток",
    dessert: "Десерт",
  };

  getOrderDishes(order, dishes).forEach((dish) => {
    const row = document.createElement("div");
    row.className = "details-row";

    const name = document.createElement("span");
    name.textContent = categories[dish.category];

    const value = document.createElement("span");
    value.textContent = `${dish.name} (${dish.price} ₽)`;

    row.append(name, value);
    composition.appendChild(row);
  });

  document.querySelector("#edit-total").textContent =
    `Стоимость: ${getOrderTotal(order, dishes)} ₽`;

  modal.showModal();
}

async function updateOrder(orderId, data) {
  const response = await fetch(
    `${API_URL}/orders/${orderId}?api_key=${encodeURIComponent(apiKey)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error);
  }

  return result;
}

async function deleteOrder(orderId) {
  const response = await fetch(
    `${API_URL}/orders/${orderId}?api_key=${encodeURIComponent(apiKey)}`,
    {
      method: "DELETE",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
}

async function init() {
  if (!apiKey) {
    alert("API Key не указан");
    return;
  }

  try {
    const orders = await loadOrders();
    const dishes = await loadDishes();

    renderOrders(orders, dishes);
    initModals();

    document
      .querySelector("#confirm-delete")
      .addEventListener("click", async () => {
        const modal = document.querySelector("#delete-modal");
        const orderId = modal.dataset.id;

        try {
          await deleteOrder(orderId);

          modal.close();

          alert("Заказ успешно удалён");

          const updatedOrders = await loadOrders();
          renderOrders(updatedOrders, dishes);
        } catch (error) {
          alert(error.message);
        }
      });

    document
      .querySelector("#edit-form")
      .addEventListener("submit", async (event) => {
        event.preventDefault();

        const modal = document.querySelector("#edit-modal");
        const orderId = modal.dataset.id;

        const deliveryType = document.querySelector(
          'input[name="edit-delivery"]:checked',
        ).value;

        const data = {
          full_name: document.querySelector("#edit-name").value,
          email: document.querySelector("#edit-email").value,
          phone: document.querySelector("#edit-phone").value,
          delivery_address: document.querySelector("#edit-address").value,
          delivery_type: deliveryType,
          delivery_time:
            deliveryType === "by_time"
              ? document.querySelector("#edit-time").value
              : null,
          comment: document.querySelector("#edit-comment").value,
        };

        try {
          await updateOrder(orderId, data);

          modal.close();

          alert("Заказ успешно изменён");

          const updatedOrders = await loadOrders();
          renderOrders(updatedOrders, dishes);
        } catch (error) {
          alert(error.message);
        }
      });

    document
      .querySelector("#orders-list")
      .addEventListener("click", async (event) => {
        const button = event.target.closest(
          ".details-btn, .edit-btn, .delete-btn",
        );

        if (button) {
          if (button.classList.contains("delete-btn")) {
            const modal = document.querySelector("#delete-modal");

            modal.dataset.id = button.dataset.id;

            modal.showModal();

            return;
          }
          try {
            const order = await loadOrder(button.dataset.id);
            if (button.classList.contains("details-btn")) {
              showOrderDetails(order, dishes);
            } else {
              showEditOrder(order, dishes);
            }
          } catch (error) {
            alert(error.message);
          }
        }
      });
  } catch (error) {
    alert(error.message);
  }
}

init();
