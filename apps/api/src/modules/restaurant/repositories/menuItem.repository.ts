import { MenuItemModel, type IMenuItem } from "../models/menuItem.model.js";

export class MenuItemRepository {
  /**
   * Find a single menu item by its MongoDB ObjectId string.
   */
  async findById(id: string): Promise<IMenuItem | null> {
    return MenuItemModel.findById(id).lean();
  }
}

export const menuItemRepository = new MenuItemRepository();
