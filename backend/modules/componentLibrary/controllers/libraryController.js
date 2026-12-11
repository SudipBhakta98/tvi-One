import mongoose from 'mongoose';
import Library from '../models/libraryModel.js';
import path from "node:path";
import fs from "node:fs";
import {
  libraryUploadRootDirectory,
  serializeLibraryFile,
} from "../services/storage/libraryStorage.js";

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// 1. Create a new component entry (Step 1: name, number, description, imageUrl)
export async function createComponent(req, res) {
  try {
    const { componentName, componentNumber, description = '', imageUrl = '' } = req.body;

    if (!componentName?.trim() || !componentNumber?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'componentName and componentNumber are required.'
      });
    }

    const existing = await Library.findOne({
      componentNumber: componentNumber.trim()
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Component number "${componentNumber.trim()}" already exists.`
      });
    }

    const component = await Library.create({
      componentName: componentName.trim(),
      componentNumber: componentNumber.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      suppliers: []
    });

    return res.status(201).json({
      success: true,
      message: 'Component created successfully.',
      data: component
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate componentNumber.'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to create component.',
      error: error.message
    });
  }
}

// Get all components (unsorted or sorted by latest)
export async function getAllComponents(req, res) {
  try {
    const components = await Library.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: components.length,
      data: components
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch components.',
      error: error.message
    });
  }
}

// 2. Get all or search components (by keyword, componentNumber, supplierName, or sapCode)
export async function searchComponents(req, res) {
  try {
    const {
      q = '',
      componentNumber = '',
      supplierName = '',
      sapCode = '',
      page = 1,
      limit = 20
    } = req.query;

    const filter = {};

    if (componentNumber.trim()) {
      filter.componentNumber = new RegExp(escapeRegex(componentNumber.trim()), 'i');
    }

    if (supplierName.trim()) {
      filter['suppliers.supplierName'] = new RegExp(escapeRegex(supplierName.trim()), 'i');
    }

    if (sapCode.trim()) {
      filter['suppliers.sapCode'] = new RegExp(escapeRegex(sapCode.trim()), 'i');
    }

    if (q.trim()) {
      const pattern = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { componentName: pattern },
        { componentNumber: pattern },
        { description: pattern },
        { 'suppliers.supplierName': pattern },
        { 'suppliers.sapCode': pattern }
      ];
    }

    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      Library.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Library.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to search components.',
      error: error.message
    });
  }
}

// 3. Get single component by ID
export async function getComponentById(req, res) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID.'
      });
    }

    const component = await Library.findById(id);

    if (!component) {
      return res.status(404).json({
        success: false,
        message: 'Component not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: component
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch component.',
      error: error.message
    });
  }
}

// 4. Update component details (name, number, description, imageUrl)
export async function updateComponent(req, res) {
  try {
    const { id } = req.params;
    const { componentName, componentNumber, description, imageUrl } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID.'
      });
    }

    const updates = {};
    if (componentName !== undefined) updates.componentName = componentName.trim();
    if (componentNumber !== undefined) updates.componentNumber = componentNumber.trim();
    if (description !== undefined) updates.description = description.trim();
    if (imageUrl !== undefined) updates.imageUrl = imageUrl.trim();

    const updatedComponent = await Library.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedComponent) {
      return res.status(404).json({
        success: false,
        message: 'Component not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Component updated successfully.',
      data: updatedComponent
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Another component already uses that componentNumber.'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to update component.',
      error: error.message
    });
  }
}

// 5. Delete a component
export async function deleteComponent(req, res) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID.'
      });
    }

    const deletedComponent = await Library.findByIdAndDelete(id);

    if (!deletedComponent) {
      return res.status(404).json({
        success: false,
        message: 'Component not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Component deleted successfully.',
      data: { id: deletedComponent._id }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete component.',
      error: error.message
    });
  }
}

// 6. Add a supplier entry to a component
export async function addSupplier(req, res) {
  try {
    const { id } = req.params;
    const { supplierName, sapCode, price, contactDetails = {} } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID.'
      });
    }

    if (!supplierName?.trim() || !sapCode?.trim() || price === undefined || price === null) {
      return res.status(400).json({
        success: false,
        message: 'supplierName, sapCode, and price are required.'
      });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'price must be a valid non-negative number.'
      });
    }

    const newSupplierEntry = {
      supplierName: supplierName.trim(),
      sapCode: sapCode.trim(),
      price: numericPrice,
      contactDetails: {
        contactPerson: contactDetails.contactPerson?.trim() || '',
        phone: contactDetails.phone?.trim() || '',
        email: contactDetails.email?.trim().toLowerCase() || ''
      }
    };

    const updatedComponent = await Library.findByIdAndUpdate(
      id,
      { $push: { suppliers: newSupplierEntry } },
      { new: true, runValidators: true }
    );

    if (!updatedComponent) {
      return res.status(404).json({
        success: false,
        message: 'Component not found.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Supplier added to component.',
      data: updatedComponent
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to add supplier.',
      error: error.message
    });
  }
}

// 7. Edit an existing supplier entry inside a component
export async function editSupplier(req, res) {
  try {
    const { id, supplierId } = req.params;
    const { supplierName, sapCode, price, contactDetails } = req.body;

    if (!isValidObjectId(id) || !isValidObjectId(supplierId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID or supplier ID.'
      });
    }

    const setFields = {};
    if (supplierName !== undefined) {
      setFields['suppliers.$.supplierName'] = supplierName.trim();
    }
    if (sapCode !== undefined) {
      setFields['suppliers.$.sapCode'] = sapCode.trim();
    }
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'price must be a valid non-negative number.'
        });
      }
      setFields['suppliers.$.price'] = numericPrice;
    }
    if (contactDetails !== undefined) {
      if (contactDetails.contactPerson !== undefined) {
        setFields['suppliers.$.contactDetails.contactPerson'] = contactDetails.contactPerson.trim();
      }
      if (contactDetails.phone !== undefined) {
        setFields['suppliers.$.contactDetails.phone'] = contactDetails.phone.trim();
      }
      if (contactDetails.email !== undefined) {
        setFields['suppliers.$.contactDetails.email'] = contactDetails.email.trim().toLowerCase();
      }
    }

    const updatedComponent = await Library.findOneAndUpdate(
      { _id: id, 'suppliers._id': supplierId },
      { $set: setFields },
      { new: true, runValidators: true }
    );

    if (!updatedComponent) {
      return res.status(404).json({
        success: false,
        message: 'Component or supplier entry not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Supplier updated successfully.',
      data: updatedComponent
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update supplier.',
      error: error.message
    });
  }
}

// 8. Delete/remove a supplier entry from a component
export async function deleteSupplier(req, res) {
  try {
    const { id, supplierId } = req.params;

    if (!isValidObjectId(id) || !isValidObjectId(supplierId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid component ID or supplier ID.'
      });
    }

    const updatedComponent = await Library.findByIdAndUpdate(
      id,
      { $pull: { suppliers: { _id: supplierId } } },
      { new: true }
    );

    if (!updatedComponent) {
      return res.status(404).json({
        success: false,
        message: 'Component not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Supplier removed from component.',
      data: updatedComponent
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to remove supplier.',
      error: error.message
    });
  }
}

// Upload single or multiple component images/files
export async function uploadLibraryFiles(req, res) {
  try {
    const files = (req.files || []).map((file) => serializeLibraryFile(file));

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded.",
      });
    }

    return res.status(201).json({
      success: true,
      imageUrl: files[0].url,
      files,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Failed to upload component files.",
      error: error.message,
    });
  }
}

// Inline view or force download (?download=1) for a stored library file
export async function downloadLibraryFile(req, res) {
  try {
    const filename = path.basename(req.params.filename || "");
    const filePath = path.resolve(libraryUploadRootDirectory, filename);

    // Prevent path traversal outside libraryUploadRootDirectory
    if (
      !filename ||
      !filePath.startsWith(libraryUploadRootDirectory + path.sep) ||
      !fs.existsSync(filePath)
    ) {
      return res.status(404).json({
        success: false,
        message: "File not found.",
      });
    }

    const disposition = req.query.download === "1" ? "attachment" : "inline";
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    return res.sendFile(filePath);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Failed to download file.",
      error: error.message,
    });
  }
}