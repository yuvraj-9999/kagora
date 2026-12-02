import AppError from "../../shared/errors/AppError.js";
import * as userRepository from "./user.repository.js";

export const getCurrentUser = async (userId) => {
    const user = await userRepository.findById(userId);

    if (!user) {
        throw new AppError("User not found", 404);
    }

    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
    };
};
