import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { Payment } from './payment.entity';
import { Measurement } from './measurement.entity';
import { MeasurementItem } from './measurement-item.entity';
import { WorkCost } from './work-cost.entity';
import { PaymentSchedule } from './payment-schedule.entity';
import { PaymentReceipt } from './payment-receipt.entity';
import { PurchaseOrder, PurchaseOrderItem } from './purchase-order.entity';
import { PaymentInstallment } from './payment-installment.entity';
import { Debt, DebtPayment } from './debt.entity';
import { BankStatement, BankStatementEntry } from './bank-statement.entity';
import { MeasurementsService } from './measurements.service';
import { MeasurementsController } from './measurements.controller';
import { Task } from '../tasks/task.entity';
import { DreCategory, BankAccount, CostCenter, ChartOfAccounts, CashRegister, PaymentMethodConfig } from './finance-config.entity';
import { FinanceConfigService } from './finance-config.service';
import { FinanceConfigController } from './finance-config.controller';
import { TaxSettings } from './tax-settings.entity';
import { TaxService, TaxController } from './tax';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Payment, Measurement, MeasurementItem, Task, WorkCost, PaymentSchedule, PaymentReceipt, PurchaseOrder, PurchaseOrderItem, PaymentInstallment,
      DreCategory, BankAccount, CostCenter, ChartOfAccounts, CashRegister, PaymentMethodConfig,
      Debt, DebtPayment, BankStatement, BankStatementEntry, TaxSettings,
    ]),
    MulterModule.register({
      storage: diskStorage({
        destination: './uploads/invoices',
        filename: (_, file, cb) => {
          const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = file.originalname.split('.').pop();
          cb(null, `invoice-${unique}.${ext}`);
        },
      }),
    }),
  ],
  controllers: [FinanceController, MeasurementsController, FinanceConfigController, TaxController],
  providers: [FinanceService, MeasurementsService, FinanceConfigService, TaxService],
  exports: [FinanceService, MeasurementsService, FinanceConfigService],
})
export class FinanceModule { }
