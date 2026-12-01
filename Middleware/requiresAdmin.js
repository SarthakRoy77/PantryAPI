function requireAdmin(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Please log in to access this route' });
    }
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You need to be an admin to access this route' });
    }
    return next();
  } catch (error) {
    return res.status(500).json({message : `Error in Middleware requiresAdmin ${error.message}`});
  }
}

export default requireAdmin;