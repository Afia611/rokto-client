import "server-only";
import { MongoClient, type Db } from "mongodb";
import { getServerEnv } from "./server-env";

const globalForMongo = globalThis as typeof globalThis & {
  __roktMongoClient?: MongoClient;
  __roktMongoUri?: string;
};

export function getMongoClient(): MongoClient {
  const { mongodbUri } = getServerEnv();

  if (
    !globalForMongo.__roktMongoClient ||
    globalForMongo.__roktMongoUri !== mongodbUri
  ) {
    globalForMongo.__roktMongoClient = new MongoClient(mongodbUri, {
      appName: "blood-donation-client",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    globalForMongo.__roktMongoUri = mongodbUri;
  }

  return globalForMongo.__roktMongoClient;
}

export function getMongoDb(): Db {
  const { mongodbDbName } = getServerEnv();
  return getMongoClient().db(mongodbDbName);
}
