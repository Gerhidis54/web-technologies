from flask import Flask, jsonify, request
from flask_cors import CORS
import json
from pathlib import Path
from datetime import datetime
import sqlite3
import os
from zoneinfo import ZoneInfo

app = Flask(__name__)
CORS(app)

API_KEY = os.getenv("API_KEY")

DB_PATH = Path(__file__).parent / "order.db"

def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                subscribe INTEGER DEFAULT 0,
                phone TEXT NOT NULL,
                delivery_address TEXT NOT NULL,
                delivery_type TEXT NOT NULL,
                delivery_time TEXT,
                comment TEXT,
                soup_id INTEGER,
                main_course_id INTEGER,
                salad_id INTEGER,
                drink_id INTEGER NOT NULL,
                dessert_id INTEGER,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                student_id INTEGER NOT NULL
            )
        """)

init_db()

@app.route("/labs/api/dishes", methods=["GET"])
def get_dishes():
    path = Path(__file__).parent / "dishes.json"
    with open(path, encoding="utf-8") as file:
        dishes = json.load(file)
    return jsonify(dishes)

@app.route("/labs/api/orders", methods=["POST"])
def create_order():
    api_key = request.args.get("api_key")

    if not API_KEY or api_key != API_KEY:
            return jsonify({
            "error": "Необходимо передать корректный API Key"
        }), 401
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Некорректные данные"}), 400

    required_fields = [
        "full_name",
        "email",
        "phone",
        "delivery_address",
        "delivery_type",
        "drink_id"
    ]

    for field in required_fields:
        if not data.get(field):
            return jsonify({
                "error": f"Не заполнено поле {field}"
            }), 400

    soup = data.get("soup_id")
    main = data.get("main_course_id")
    starter = data.get("salad_id")
    drink = data.get("drink_id")

    valid_combo = drink and (main or (soup and starter))

    if not valid_combo:
        return jsonify({
        "error": "Состав заказа не соответствует доступным комбо"
    }), 400 

    dishes = get_dishes().get_json()

    categories = {
        "soup_id": "soup",
        "main_course_id": "main",
        "salad_id": "starter",
        "drink_id": "drink",
        "dessert_id": "dessert"
    }

    for field, category in categories.items():
        dish_id = data.get(field)

        if dish_id is not None:
            if not any(
                dish["id"] == dish_id and dish["category"] == category
                for dish in dishes
            ):
                return jsonify({
                    "error": f"Некорректное блюдо: {field}"
                }), 400

    delivery_type = data.get("delivery_type")
    delivery_time = data.get("delivery_time")

    if delivery_type not in ["now", "by_time"]:
        return jsonify({
            "error": "Некорректный тип доставки"
        }), 400

    if delivery_type == "by_time":
        if not delivery_time:
            return jsonify({
                "error": "Укажите время доставки"
            }), 400

        try:
            time = datetime.strptime(delivery_time, "%H:%M").time()
        except (ValueError, TypeError):
            return jsonify({
                "error": "Некорректный формат времени"
            }), 400

        if not (datetime.strptime("07:00", "%H:%M").time()
                <= time <=
                datetime.strptime("23:00", "%H:%M").time()):
            return jsonify({
                "error": "Доставка осуществляется с 7:00 до 23:00"
            }), 400

        if time.minute % 5 != 0:
            return jsonify({
                "error": "Время доставки указывается с шагом в 5 минут"
            }), 400

        current_time = datetime.now(ZoneInfo("Europe/Moscow")).time()

        if time < current_time:
            return jsonify({
                "error": "Время доставки не может быть раньше текущего"
            }), 400

    now = datetime.now().isoformat()
    student_id = 1

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("BEGIN IMMEDIATE")

        count = conn.execute(
            "SELECT COUNT(*) FROM orders WHERE student_id = ?",
            (student_id,)
        ).fetchone()[0]

        if count >= 10:
            return jsonify({
                "error": "Достигнуто максимальное количество заказов"
            }), 400
        cursor = conn.execute("""
            INSERT INTO orders (
                full_name, email, subscribe, phone,
                delivery_address, delivery_type,
                delivery_time, comment, soup_id,
                main_course_id, salad_id, drink_id,
                dessert_id, created_at, updated_at,
                student_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data["full_name"],
            data["email"],
            data.get("subscribe", 0),
            data["phone"],
            data["delivery_address"],
            delivery_type,
            delivery_time if delivery_type == "by_time" else None,
            data.get("comment"),
            data.get("soup_id"),
            data.get("main_course_id"),
            data.get("salad_id"),
            data["drink_id"],
            data.get("dessert_id"),
            now,
            now,
            student_id
        ))

        order_id = cursor.lastrowid

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        order = conn.execute(
            "SELECT * FROM orders WHERE id = ?",
            (order_id,)
        ).fetchone()

    return jsonify(dict(order)), 201

@app.route("/labs/api/orders", methods=["GET"])
def get_orders():
    api_key = request.args.get("api_key")

    if not API_KEY or api_key != API_KEY:
        return jsonify({
            "error": "Необходимо передать корректный API Key"
        }), 401

    student_id = 1

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        orders = conn.execute(
            """
            SELECT * FROM orders
            WHERE student_id = ?
            ORDER BY created_at DESC
            """,
            (student_id,)
        ).fetchall()

    return jsonify([dict(order) for order in orders])

@app.route("/labs/api/orders/<int:order_id>", methods=["GET"])
def get_order(order_id):
    api_key = request.args.get("api_key")

    if not API_KEY or api_key != API_KEY:
        return jsonify({
            "error": "Необходимо передать корректный API Key"
        }), 401

    student_id = 1

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        order = conn.execute(
            """
            SELECT * FROM orders
            WHERE id = ? AND student_id = ?
            """,
            (order_id, student_id)
        ).fetchone()

    if order is None:
        return jsonify({
            "error": "Заказ не найден"
        }), 404

    return jsonify(dict(order))

@app.route("/labs/api/orders/<int:order_id>", methods=["DELETE"])
def delete_order(order_id):
    api_key = request.args.get("api_key")

    if not API_KEY or api_key != API_KEY:
        return jsonify({
            "error": "Необходимо передать корректный API Key"
        }), 401

    student_id = 1

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        conn.execute("BEGIN IMMEDIATE")

        order = conn.execute(
            """
            SELECT * FROM orders
            WHERE id = ? AND student_id = ?
            """,
            (order_id, student_id)
        ).fetchone()

        if order is None:
            return jsonify({
                "error": "Заказ не найден"
            }), 404

        conn.execute(
            """
            DELETE FROM orders
            WHERE id = ? AND student_id = ?
            """,
            (order_id, student_id)
        )

    return jsonify(dict(order))

@app.route("/labs/api/orders/<int:order_id>", methods=["PUT"])
def update_order(order_id):
    api_key = request.args.get("api_key")

    if not API_KEY or api_key != API_KEY:
        return jsonify({
            "error": "Необходимо передать корректный API Key"
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Некорректные данные"
        }), 400

    student_id = 1

    allowed_fields = [
        "full_name",
        "email",
        "phone",
        "delivery_address",
        "delivery_type",
        "delivery_time",
        "comment"
    ]

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        conn.execute("BEGIN IMMEDIATE")

        order = conn.execute(
            """
            SELECT * FROM orders
            WHERE id = ? AND student_id = ?
            """,
            (order_id, student_id)
        ).fetchone()

        if order is None:
            return jsonify({
                "error": "Заказ не найден"
            }), 404

        updated = dict(order)

        for field in allowed_fields:
            if field in data:
                updated[field] = data[field]

        required_fields = [
            "full_name",
            "email",
            "phone",
            "delivery_address",
            "delivery_type"
        ]

        for field in required_fields:
            if not updated.get(field):
                return jsonify({
                    "error": f"Не заполнено поле {field}"
                }), 400

        delivery_type = updated["delivery_type"]
        delivery_time = updated["delivery_time"]

        if delivery_type not in ["now", "by_time"]:
            return jsonify({
                "error": "Некорректный тип доставки"
            }), 400

        if delivery_type == "by_time":
            if not delivery_time:
                return jsonify({
                    "error": "Укажите время доставки"
                }), 400

            try:
                time = datetime.strptime(
                    delivery_time, "%H:%M"
                ).time()
            except (ValueError, TypeError):
                return jsonify({
                    "error": "Некорректный формат времени"
                }), 400

            if not (
                datetime.strptime("07:00", "%H:%M").time()
                <= time <=
                datetime.strptime("23:00", "%H:%M").time()
            ):
                return jsonify({
                    "error": "Доставка осуществляется с 7:00 до 23:00"
                }), 400

            if time.minute % 5 != 0:
                return jsonify({
                    "error": "Время доставки указывается с шагом в 5 минут"
                }), 400

            current_time = datetime.now(
                ZoneInfo("Europe/Moscow")
            ).time()

            if time < current_time:
                return jsonify({
                    "error": "Время доставки не может быть раньше текущего"
                }), 400

        else:
            updated["delivery_time"] = None

        updated["updated_at"] = datetime.now().isoformat()

        conn.execute(
            """
            UPDATE orders
            SET full_name = ?,
                email = ?,
                phone = ?,
                delivery_address = ?,
                delivery_type = ?,
                delivery_time = ?,
                comment = ?,
                updated_at = ?
            WHERE id = ? AND student_id = ?
            """,
            (
                updated["full_name"],
                updated["email"],
                updated["phone"],
                updated["delivery_address"],
                updated["delivery_type"],
                updated["delivery_time"],
                updated["comment"],
                updated["updated_at"],
                order_id,
                student_id
            )
        )

    return jsonify(updated)

if __name__ == "__main__":
    app.run(port=5000)