import assert from "node:assert/strict";
import test from "node:test";

import { createApp } from "../server/app.js";
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  getProductImageData,
  getPublicProducts,
  normalizeProductInput,
  updateProduct,
} from "../server/products/service.js";
import { parseProductImagePath } from "../server/products/images.js";

const firstImage = `data:image/png;base64,${Buffer.from("première photo").toString("base64")}`;
const secondImage = `data:image/jpeg;base64,${Buffer.from("deuxième photo").toString("base64")}`;

function getProductInput(overrides = {}) {
  return normalizeProductInput({
    name: "Produit test photos",
    category: "Ventilation industrielle",
    amount: 1000,
    images: [{ imageData: firstImage }, { imageData: secondImage }],
    options: [{ label: "Grand", amount: 2000, images: [{ imageData: secondImage }] }],
    ...overrides,
  });
}

async function readStoredImage(imagePath) {
  const { slug, imageHash } = parseProductImagePath(imagePath);
  return getProductImageData(slug, imageHash);
}

test("les listes de produits donnent l'adresse des photos, jamais leur contenu", async () => {
  const product = await createProduct(getProductInput());

  try {
    for (const products of [await getPublicProducts(), await getAdminProducts()]) {
      assert.doesNotMatch(JSON.stringify(products), /data:image/);
    }

    assert.match(product.imageData, /^\/images\/produits\/[a-z0-9-]+\/[a-f0-9]{32}$/);
    assert.equal(await readStoredImage(product.images[1].imageData), secondImage);
    assert.equal(await readStoredImage(product.options[0].images[0].imageData), secondImage);
  } finally {
    await deleteProduct(product.slug);
  }
});

test("enregistrer un produit garde les photos déjà en place et accepte un nouvel ordre", async () => {
  const product = await createProduct(getProductInput());

  try {
    const updated = await updateProduct(
      product.slug,
      getProductInput({
        description: "Nouveau texte",
        images: [...product.images].reverse(),
        options: product.options,
      }),
    );

    assert.equal(updated.description, "Nouveau texte");
    assert.equal(await readStoredImage(updated.imageData), secondImage);
    assert.equal(await readStoredImage(updated.images[1].imageData), firstImage);
    assert.equal(await readStoredImage(updated.options[0].images[0].imageData), secondImage);
  } finally {
    await deleteProduct(product.slug);
  }
});

test("une photo introuvable bloque l'enregistrement au lieu d'être perdue", async () => {
  const product = await createProduct(getProductInput());
  const missingImage = `/images/produits/${product.slug}/${"0".repeat(32)}`;

  try {
    await assert.rejects(
      updateProduct(product.slug, getProductInput({ images: [{ imageData: missingImage }] })),
      /Rechargez la page/,
    );
    assert.equal(await readStoredImage(product.imageData), firstImage);
  } finally {
    await deleteProduct(product.slug);
  }
});

test("GET /images/produits sert la photo avec un cache long et 404 sinon", async () => {
  const product = await createProduct(getProductInput());
  const server = await new Promise((resolve) => {
    const listener = createApp().listen(0, "127.0.0.1", () => resolve(listener));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const response = await fetch(baseUrl + product.images[1].imageData);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/jpeg");
    assert.match(response.headers.get("cache-control"), /immutable/);
    assert.equal(await response.text(), "deuxième photo");

    const missing = await fetch(`${baseUrl}/images/produits/${product.slug}/${"0".repeat(32)}`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await deleteProduct(product.slug);
  }
});
