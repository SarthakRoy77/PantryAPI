import express from 'express';
import verifyToken from '../Middleware/verifyToken.js';
import { db } from '../dist/src/prisma/db.js';
import requiresLogin from '../Middleware/requiresLogin.js';

const router = express.Router();

const parsePositiveInt = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const parseNonNegativeInt = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
};

router.get('/FoodItem', verifyToken, async (req, res) => {
  try {
    const foodItems = await db.orm.public.FoodItem.all();

    return res.status(200).json({
      message: 'Retrieved all food items successfully',
      foodItems,
    });
  } catch (error) {
    return res.status(500).json({ message: `Error in GET /FoodItem: ${error.message}` });
  }
});

router.get('/FoodItem/by-price/:price', verifyToken, requireAdmin, async (req, res) => {
  try {
    const price = parsePositiveInt(req.params.price);
    if (!price) {
      return res.status(400).json({ message: 'Price must be a positive integer' });
    }

    const foodItems = await db.orm.public.FoodItem
      .where({ price: { lt: price } })
      .all();

    if (foodItems.length === 0) {
      return res.status(404).json({ message: `No food items found with price less than ₹${price}` });
    }

    return res.status(200).json({
      message: 'Retrieved food items successfully',
      foodItems,
    });
  } catch (error) {
    return res.status(500).json({ message: `Error in GET /FoodItem/by-price/:price: ${error.message}` });
  }
});

router.get('/FoodItem/by-calories/:calories', verifyToken, requireAdmin, async (req, res) => {
  try {
    const calories = parseNonNegativeInt(req.params.calories);
    if (calories === null) {
      return res.status(400).json({ message: 'Calories must be a non-negative integer' });
    }

    const foodItems = await db.orm.public.FoodItem
      .where({ calories: { lt: calories } })
      .all();

    if (foodItems.length === 0) {
      return res.status(404).json({ message: `No food items found with calories less than ${calories}` });
    }

    return res.status(200).json({
      message: 'Retrieved food items successfully',
      foodItems,
    });
  } catch (error) {
    return res.status(500).json({ message: `Error in GET /FoodItem/by-calories/:calories: ${error.message}` });
  }
});

router.get('/FoodItem/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ message: 'ID must be a positive integer' });
    }

    const foodItem = await db.orm.public.FoodItem.where({ id }).first();

    if (!foodItem) {
      return res.status(404).json({ message: `Food item with ID ${id} not found` });
    }
    return res.status(200).json({ message: 'Retrieved food item successfully', foodItem });
  } catch (error) {
    return res.status(500).json({ message: `Error in GET /FoodItem/:id: ${error.message}` });
  }
});

router.post('/addInCart/:id', verifyToken, requiresLogin, async (req, res) => {
  try {
    const userId = req.user.id;
    const id = parsePositiveInt(req.params.id);

    if (!id || id <= 0) {
      return res.status(400).json({ message: 'Valid foodItemId is required' });
    }

    const foodItem = await db.orm.public.FoodItem
      .whereUnique({ id })
      .first();

    if (!foodItem) {
      return res.status(404).json({ message: 'Food item not found' });
    }

    if (foodItem.stockQuantity <= foodItem.lowStockThreshold) {
      return res.status(400).json({ message: `${foodItem.name} is low on stock. ${foodItem.stockQuantity} left` });
    }

    const existingCart = await db.orm.public.Cart
      .whereUnique({ ownerId: userId })
      .first();

    let updatedCart;

    if (!existingCart) {
      updatedCart = await db.orm.public.Cart.create({
        ownerId: userId,
        items: [foodItem.name],
        price: foodItem.price,
      });
    } else {
      updatedCart = await db.orm.public.Cart
        .whereUnique({ ownerId: userId })
        .update({
          items: [...existingCart.items, foodItem.name],
          price: existingCart.price + foodItem.price,
        });
    }

    return res.status(200).json({
      message: `${foodItem.name} added to cart`,
      cart: updatedCart,
    });
  } catch (error) {
    return res.status(500).json({ message: `Error in /addInCart: ${error.message}` });
  }
});

router.get('/getCart', verifyToken, requiresLogin, async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(500).json({ message: 'Some unreccognized error occured while logging you in ' });
    }

    const allItemsInCart = await db.orm.public.Cart
      .whereUnique({ ownerId: userId })
      .all();

    return res.status(200).json({
      message: 'All Items in your cart were retrieved successfully',
      allItemsInCart: allItemsInCart,
    });
  } catch (error) {
    return res.status(500).json({ message: `Error in GET /getCart ${error.message}` });
  }
});

router.delete('/cartItemDelete/:id', verifyToken, requiresLogin, async (req, res) => {
  try {
    const userId = req.user.id;
    const id = parsePositiveInt(req.params.id);

    if (!userId) {
      return res.status(500).json({ message: 'Some unreccognized error occured while logging you in ' });
    }

    if (!id) {
      return res.status(400).json({ message: 'ID must be a positive integer' });
    }

    const itemInCart = await db.orm.public.Cart
      .whereUnique({
        ownerId: userId,
        id: id,
      })
      .delete();

    if (!itemInCart) {
      return res.status(404).json({ message: 'A Item with the given ID was not found. Invalid ID' });
    }

    return res.status(200).json({ message: `The Item in Cart with the id ${id} was deleted successfully` });
  } catch (error) {
    return res.status(500).json({ message: `Error in DELETE /cartItemDelete ${error.message}` });
  }
});

export default router;