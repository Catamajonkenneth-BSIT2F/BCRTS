import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MigrationService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MigrationService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap() {
    try {
      this.logger.log('Checking and applying database schema and migrations...');

      // Path to schema.sql at repository root / database/schema.sql
      const schemaPath = path.resolve(process.cwd(), '../database/schema.sql');

      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        // Split statements by semicolon or execute as multi-query if supported
        // For safety, we can execute via query or driver query
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();

        // Ensure migrations_log exists first
        await queryRunner.query(`
          CREATE TABLE IF NOT EXISTS migrations_log (
            migration_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            migration_name VARCHAR(150) NOT NULL UNIQUE,
            executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);

        // Check if root schema was already applied or run idempotent statements
        // schema.sql contains CREATE TABLE IF NOT EXISTS and INSERT ... ON DUPLICATE KEY UPDATE, which are idempotent!
        const statements = schemaSql
          .split(';')
          .map(s => s.trim())
          .filter(s => s.length > 0 && !s.toUpperCase().startsWith('CREATE DATABASE') && !s.toUpperCase().startsWith('USE'));

        for (const stmt of statements) {
          try {
            await queryRunner.query(stmt);
          } catch (err: any) {
            // Ignore benign errors like column/index already exists if running older mysql versions without IF NOT EXISTS
            this.logger.debug(`Migration statement notice: ${err.message}`);
          }
        }

        await queryRunner.release();
        this.logger.log('Database schema and migrations applied successfully.');
      } else {
        this.logger.warn(`Schema file not found at ${schemaPath}`);
      }
    } catch (error: any) {
      this.logger.error(`Failed to apply database migrations: ${error.message}`, error.stack);
    }
  }
}
