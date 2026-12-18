import { ApiProperty } from "@nestjs/swagger";
import { ReviewUserSummaryResponseDto } from "../../reviews/dto/review-user-summary-response.dto";

export class SnapshotSummaryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  gitwebUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  sourceProject!: string | null;

  @ApiProperty({ type: String, nullable: true })
  sourceBranch!: string | null;

  @ApiProperty({ type: () => ReviewUserSummaryResponseDto })
  owner!: ReviewUserSummaryResponseDto;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({
    description: "When it is deleted unless someone opens it before.",
  })
  expiresAt!: Date;
}

export class SnapshotResponseDto extends SnapshotSummaryResponseDto {
  @ApiProperty({
    description:
      "`git log -p` style text: the commits, each with its message and diff.",
  })
  content!: string;
}
