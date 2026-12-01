import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReceiptItems1764600000000 implements MigrationInterface {
  name = "AddReceiptItems1764600000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE payment_receipts ADD COLUMN IF NOT EXISTS items TEXT`);
  }

  async down(): Promise<void> {}
}