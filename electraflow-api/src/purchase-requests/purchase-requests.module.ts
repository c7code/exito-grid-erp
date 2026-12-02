import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PurchaseRequest, PurchaseRequestItem } from './purchase-request.entity';
import { Proposal } from '../proposals/proposal.entity';
import { PurchaseRequestsService } from './purchase-requests.service';
import { PurchaseRequestsController, PurchaseLinkPublicController } from './purchase-requests.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PurchaseRequest, PurchaseRequestItem, Proposal])],
  controllers: [PurchaseRequestsController, PurchaseLinkPublicController],
  providers: [PurchaseRequestsService],
})
export class PurchaseRequestsModule {}
