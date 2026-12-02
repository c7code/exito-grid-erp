import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePurchaseRequests1760000000000 implements MigrationInterface {
  name = "CreatePurchaseRequests1760000000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'purchase_requests') THEN
          CREATE TABLE purchase_requests (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "proposalId" UUID NOT NULL,
            token VARCHAR NOT NULL UNIQUE,
            title VARCHAR,
            "buyerName" VARCHAR,
            status VARCHAR NOT NULL DEFAULT 'open',
            notes TEXT,
            "completedAt" TIMESTAMP,
            "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
            "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
          );
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'purchase_request_items') THEN
          CREATE TABLE purchase_request_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "requestId" UUID NOT NULL REFERENCES purchase_requests(id) ON DELETE CASCADE,
            "proposalItemId" UUID,
            description TEXT NOT NULL,
            unit VARCHAR,
            quantity DECIMAL(15,4) NOT NULL DEFAULT 1,
            "soldUnitPrice" DECIMAL(15,2) NOT NULL DEFAULT 0,
            "costUnitPrice" DECIMAL(15,2),
            supplier VARCHAR,
            notes TEXT,
            bought BOOLEAN NOT NULL DEFAULT false,
            "sortOrder" INTEGER NOT NULL DEFAULT 0
          );
        END IF;
      END $$;
    `);
  }

  async down(): Promise<void> {}
}
