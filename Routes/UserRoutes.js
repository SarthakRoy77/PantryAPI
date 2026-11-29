import express from 'express'
import verifyToken from '../Middleware/verifyToken.js'
import {db} from '../dist/src/prisma/db.js'
import requiresLogin from '../Middleware/requiresLogin.js'

const router = express.Router()

router.post('/addInCart/:id', verifyToken, requiresLogin, async (req, res) => {
  try {
    const userId = req.user.id; 
    const id = parseInt(req.params.id);

    if (!id || id <= 0) {
      return res.status(400).json({ message: 'Valid foodItemId is required' });
    }

    const foodItem = await db.orm.public.FoodItem
      .whereUnique({ id })
      .first();

    if (!foodItem) {
      return res.status(404).json({ message: 'Food item not found' });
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


// Because this project is a small practice project there is not transaction using Stripe and only cart CRUD operations
export default router;
