import * as componentRepo from "../repositories/component.repo.js";

export const getComponents = async () => componentRepo.findAll();
