import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ReviewsModule } from "../reviews/reviews.module";
import { SnapshotCommentsController } from "./snapshot-comments.controller";
import { SnapshotCommentsService } from "./snapshot-comments.service";
import { SnapshotsController } from "./snapshots.controller";
import { SnapshotsService } from "./snapshots.service";

@Module({
  imports: [AuthModule, ReviewsModule],
  controllers: [SnapshotsController, SnapshotCommentsController],
  providers: [SnapshotsService, SnapshotCommentsService],
  exports: [SnapshotsService],
})
export class SnapshotsModule {}
