const HttpError = require('../util/HttpError');

const checkAuth = (req, res, next) => {

    try{

        const authHeader = req.get('Authorization');

        if(!authHeader){
            throw new HttpError(401, "Authentication failed");
        }

        const [bearer, email] = authHeader.split(' ');

        if(bearer !== 'Bearer' || !email){
            throw new HttpError(401, "Authentication Failed");
        }

        req.email = email;
        next();
    }
    catch(err){
        return next(err);
    }
}

module.exports = checkAuth;