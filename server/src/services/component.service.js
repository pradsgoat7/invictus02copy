import * as componentRepo from "../repositories/component.repo.js";
import * as pcbRepo from "../repositories/pcb.repo.js";
import { AppError } from "../utils/validator.js";
import { validatePcbComponentMappingInput } from "../models/component.model.js";

export const getComponents = async () => componentRepo.findAll();
export const getPcbCatalog = async () => pcbRepo.listWithBom();

export const mapComponentToPcb = async (payload) => {
  const { partCode, componentName, componentDescription, quantityRequired, monthlyRequired, currentStock } =
    validatePcbComponentMappingInput(payload);

  const pcb = await pcbRepo.findByPartCode(partCode);
  if (!pcb) {
    throw new AppError(`PCB part code not found: ${partCode}`, 404);
  }

  const existingComponent = await componentRepo.findByName(componentName);
  const partNumberForComponent = existingComponent ? existingComponent.part_number : pcb.part_code;

  let component = await componentRepo.upsertByName({
    name: componentName,
    partNumber: partNumberForComponent,
    description: componentDescription || null,
    monthlyRequired,
    reorderThreshold: 20
  });
  component = await componentRepo.updateStock(component.id, currentStock);

  const mapping = await pcbRepo.upsertPcbComponent({
    pcbId: pcb.id,
    componentId: component.id,
    quantityRequired
  });

  return {
    message: "Component mapped to PCB successfully",
    mapping,
    pcb: { id: pcb.id, partCode: pcb.part_code },
    component: {
      id: component.id,
      name: component.name,
      monthlyRequired: component.monthly_required,
      currentStock: component.current_stock
    }
  };
};
