import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import type { SQLiteDatabase } from "expo-sqlite";

type BackupImage = {
  original_uri: string;
  file_name: string;
  data: string;
};

type BackupPayload = {
  app: "quan-ly-kho";
  version: 1;
  created_at: string;
  categories: any[];
  products: any[];
  orders: any[];
  order_items: any[];
  images: BackupImage[];
};

const ensureDirectory = async (uri: string) => {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(uri, { intermediates: true });
  }
};

const safeFileName = (uri: string, index: number) => {
  const rawName = uri.split("/").pop()?.split("?")[0] || `image-${index}.jpg`;
  const cleanName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${Date.now()}-${index}-${cleanName}`;
};

const collectImages = async (rows: any[]) => {
  const imageUris = Array.from(
    new Set(
      rows
        .map((row) => row.image_uri)
        .filter((uri): uri is string => typeof uri === "string" && uri !== ""),
    ),
  );

  const images: BackupImage[] = [];
  for (let index = 0; index < imageUris.length; index += 1) {
    const uri = imageUris[index];
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists) continue;
      const data = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      images.push({
        original_uri: uri,
        file_name: safeFileName(uri, index),
        data,
      });
    } catch {
      // Dữ liệu vẫn được backup nếu một ảnh cũ không còn tồn tại.
    }
  }
  return images;
};

export const createAndShareBackup = async (db: SQLiteDatabase) => {
  const [categories, products, orders, orderItems] = await Promise.all([
    db.getAllAsync("SELECT * FROM Categories ORDER BY id"),
    db.getAllAsync("SELECT * FROM Products ORDER BY id"),
    db.getAllAsync("SELECT * FROM Orders ORDER BY id"),
    db.getAllAsync("SELECT * FROM Order_Items ORDER BY id"),
  ]);

  const payload: BackupPayload = {
    app: "quan-ly-kho",
    version: 1,
    created_at: new Date().toISOString(),
    categories,
    products,
    orders,
    order_items: orderItems,
    images: await collectImages([...categories, ...products]),
  };

  const backupDirectory = `${FileSystem.documentDirectory}backups/`;
  await ensureDirectory(backupDirectory);
  const timestamp = payload.created_at.replace(/[:.]/g, "-");
  const fileUri = `${backupDirectory}quan-ly-kho-${timestamp}.json`;
  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload), {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Thiết bị này không hỗ trợ chia sẻ file.");
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: "application/json",
    dialogTitle: "Lưu bản sao dữ liệu cửa hàng",
    UTI: "public.json",
  });
  return fileUri;
};

const validatePayload = (value: any): value is BackupPayload =>
  value?.app === "quan-ly-kho" &&
  value?.version === 1 &&
  Array.isArray(value.categories) &&
  Array.isArray(value.products) &&
  Array.isArray(value.orders) &&
  Array.isArray(value.order_items) &&
  Array.isArray(value.images);

const restoreImages = async (images: BackupImage[]) => {
  const restoredDirectory = `${FileSystem.documentDirectory}restored_images/`;
  await ensureDirectory(restoredDirectory);

  const imageMap = new Map<string, string>();
  for (let index = 0; index < images.length; index += 1) {
    const image = images[index];
    if (!image.original_uri || !image.data) continue;
    const fileName = safeFileName(image.file_name || image.original_uri, index);
    const restoredUri = `${restoredDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(restoredUri, image.data, {
      encoding: FileSystem.EncodingType.Base64,
    });
    imageMap.set(image.original_uri, restoredUri);
  }
  return imageMap;
};

export const pickAndRestoreBackup = async (db: SQLiteDatabase) => {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["application/json", "text/json"],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return false;

  const rawBackup = await FileSystem.readAsStringAsync(result.assets[0].uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const payload = JSON.parse(rawBackup);
  if (!validatePayload(payload)) {
    throw new Error("File không đúng định dạng backup của ứng dụng.");
  }

  const imageMap = await restoreImages(payload.images);
  const mappedImage = (uri: unknown) =>
    typeof uri === "string" ? imageMap.get(uri) ?? null : null;

  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM Order_Items");
    await db.runAsync("DELETE FROM Orders");
    await db.runAsync("DELETE FROM Products");
    await db.runAsync("DELETE FROM Categories");

    for (const category of payload.categories) {
      await db.runAsync(
        "INSERT INTO Categories (id, name, image_uri) VALUES (?, ?, ?)",
        [category.id, category.name, mappedImage(category.image_uri)],
      );
    }

    for (const product of payload.products) {
      await db.runAsync(
        `INSERT INTO Products
          (id, name, category_id, image_uri, price, price_s, price_m, price_l,
           quantity, import_price, low_stock_threshold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.id,
          product.name,
          product.category_id ?? null,
          mappedImage(product.image_uri),
          product.price ?? 0,
          product.price_s ?? null,
          product.price_m ?? null,
          product.price_l ?? null,
          product.quantity ?? 0,
          product.import_price ?? 0,
          product.low_stock_threshold ?? 5,
        ],
      );
    }

    for (const order of payload.orders) {
      await db.runAsync(
        `INSERT INTO Orders
          (id, created_at, total_amount, status, payment_method, customer_name, customer_phone)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          order.id,
          order.created_at,
          order.total_amount ?? 0,
          order.status ?? "completed",
          order.payment_method ?? "cash",
          order.customer_name ?? null,
          order.customer_phone ?? null,
        ],
      );
    }

    for (const item of payload.order_items) {
      await db.runAsync(
        `INSERT INTO Order_Items
          (id, order_id, product_id, product_name_at_sale, quantity,
           price_at_sale, import_price_per_item)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.order_id,
          item.product_id ?? null,
          item.product_name_at_sale,
          item.quantity ?? 0,
          item.price_at_sale ?? 0,
          item.import_price_per_item ?? 0,
        ],
      );
    }
  });

  return true;
};
