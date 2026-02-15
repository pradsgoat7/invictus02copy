import * as componentRepo from "../repositories/component.repo.js";
import * as pcbRepo from "../repositories/pcb.repo.js";
import { AppError } from "../utils/validator.js";
import { validatePcbComponentMappingInput } from "../models/component.model.js";

export const getComponents = async () => componentRepo.findAll();
export const getPcbCatalog = async () => pcbRepo.listWithBom();

export const mapComponentToPcb = async (payload) => {
  const { partCode, componentName, quantityRequired } = validatePcbComponentMappingInput(payload);

  const pcb = await pcbRepo.findByPartCode(partCode);
  if (!pcb) {
    throw new AppError(`PCB part code not found: ${partCode}`, 404);
  }

  let component = await componentRepo.findByName(componentName);
  if (!component) {
    component = await componentRepo.upsertByName({
      name: componentName,
      monthlyRequired: 3000,
      reorderThreshold: 20
    });
  }

  const mapping = await pcbRepo.upsertPcbComponent({
    pcbId: pcb.id,
    componentId: component.id,
    quantityRequired
  });

  return {
    message: "Component mapped to PCB successfully",
    mapping,
    pcb: { id: pcb.id, partCode: pcb.part_code },
    component: { id: component.id, name: component.name }
  };
};
