import mongoose from 'mongoose';
import Library from '../models/libraryModel.js';
import fs from "node:fs/promises";
import path from "node:path";
import { saveFiles, downloadFile } from "../../../utilitys/fileUploadUtils.js";

const MODEL_NAME = 'library';

const TEXT_FIELDS = [
  'componentName', 'componentNumber', 'description',
  'material_type', 'specifications', 'finish', 'imageUrl'
];

function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Multipart requests send objects and arrays as JSON strings
function parseJson(value, fallback) {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    const error = new Error(`Invalid JSON value: ${value}`);
    error.status = 400;
    throw error;
  }
}

function readComponentFields(body = {}) {
  const fields = {};
  for (const name of TEXT_FIELDS) {
    if (body[name] !== undefined) fields[name] = String(body[name]).trim();
  }
  if (body.weight !== undefined) fields.weight = Number(body.weight || 0);
  if (body.dimensions !== undefined) fields.dimensions = parseJson(body.dimensions, {});
  return fields;
}

async function saveLibraryFiles(files) {
  const savedFiles = await saveFiles({ files, modelName: MODEL_NAME });
  // The utility returns /api/files/library/..., which server.js does not serve
  return savedFiles.map((file) => ({
    ...file,
    url: `/api/library/files/${encodeURIComponent(file.disk_name)}`
  }));
}

// The utility has no delete, so downloadFile resolves the safe full path first
async function removeLibraryFiles(attachments) {
  await Promise.all(
    attachments.map(async ({ file_path }) => {
      try {
        const { full_path } = await downloadFile({ modelName: MODEL_NAME, filename: path.basename(file_path) });
        await fs.unlink(full_path);
      } catch (error) {
        if (error.status !== 404) console.error('Library file cleanup failed:', error.message);
      }
    })
  );
}

async function saveComponentUploads(files = {}) {
  return {
    image: await saveLibraryFiles(files.image),
    attachments: await saveLibraryFiles(files.attachments)
  };
}

function sendError(res, error, fallbackMessage) {
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'Component number already exists.' });
  }
  const isInvalidInput = ['ValidationError', 'CastError'].includes(error.name);
  const status = error.status || (isInvalidInput ? 400 : 500);
  return res.status(status).json({
    success: false,
    message: status < 500 ? error.message : fallbackMessage,
    error: error.message
  });
}

// 1. Create a component with its details, images and attachments
export async function createComponent(req, res) {
  let uploads;
  try {
    const fields = readComponentFields(req.body);

    if (!fields.componentName || !fields.componentNumber) {
      return res.status(400).json({
        success: false,
        message: 'componentName and componentNumber are required.'
      });
    }

    if (await Library.exists({ componentNumber: fields.componentNumber })) {
      return res.status(409).json({
        success: false,
        message: `Component number "${fields.componentNumber}" already exists.`
      });
    }

    uploads = await saveComponentUploads(req.files);
    const component = await Library.create({
      ...fields,
      ...uploads,
      imageUrl: uploads.image[0]?.url ?? fields.imageUrl
    });

    return res.status(201).json({
      success: true,
      message: 'Component created successfully.',
      data: component
    });
  } catch (error) {
    if (uploads) await removeLibraryFiles([...uploads.image, ...uploads.attachments]);
    return sendError(res, error, 'Failed to create component.');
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
        { material_type: pattern },
        { specifications: pattern },
        { finish: pattern },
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

// 4. Update details, add new files and remove files listed in removeFileIds
export async function updateComponent(req, res) {
  let uploads;
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid component ID.' });
    }

    const component = await Library.findById(id);
    if (!component) {
      return res.status(404).json({ success: false, message: 'Component not found.' });
    }

    const { dimensions, ...fields } = readComponentFields(req.body);
    const removeIds = new Set(parseJson(req.body?.removeFileIds, []).map(String));
    const removedFiles = [];

    component.set(fields);
    if (dimensions) {
      component.set('dimensions', { ...component.toObject().dimensions, ...dimensions });
    }

    uploads = await saveComponentUploads(req.files);
    for (const field of ['image', 'attachments']) {
      const keptFiles = [];
      for (const file of component[field]) {
        (removeIds.has(String(file._id)) ? removedFiles : keptFiles).push(file);
      }
      component[field] = [...keptFiles, ...uploads[field]];
    }

    const isCoverRemoved = removedFiles.some((file) => file.url === component.imageUrl);
    if (component.image.length) component.imageUrl = component.image[0].url;
    else if (isCoverRemoved) component.imageUrl = '';

    await component.save();
    await removeLibraryFiles(removedFiles);

    return res.status(200).json({
      success: true,
      message: 'Component updated successfully.',
      data: component
    });
  } catch (error) {
    if (uploads) await removeLibraryFiles([...uploads.image, ...uploads.attachments]);
    return sendError(res, error, 'Failed to update component.');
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

    await removeLibraryFiles([...deletedComponent.image, ...deletedComponent.attachments]);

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

// Standalone upload, returns file metadata
export async function uploadLibraryFiles(req, res) {
  try {
    const files = await saveLibraryFiles(req.files);

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded.' });
    }

    return res.status(201).json({ success: true, imageUrl: files[0].url, files });
  } catch (error) {
    return sendError(res, error, 'Failed to upload component files.');
  }
}

// Inline view or force download (?download=1) for a stored library file
export async function downloadLibraryFile(req, res) {
  try {
    const file = await downloadFile({ modelName: MODEL_NAME, filename: req.params.filename });
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename*=UTF-8''${encodeURIComponent(file.disk_name)}`
    );
    return res.sendFile(file.full_path);
  } catch (error) {
    return sendError(res, error, 'Failed to download file.');
  }
}
