//Requires Login logic
const requiresLogin =  (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({message : "Please Login to access this route"});
        }

        return next();
    }
    catch (error) {
        return res.status(500).json({message : `Error in Middleware requiresLogin ${error.message}`});
    }
};

export default requiresLogin;