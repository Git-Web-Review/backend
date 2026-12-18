import { ApiProperty } from "@nestjs/swagger";
import { ReviewUserSummaryResponseDto } from "../../reviews/dto/review-user-summary-response.dto";

export class SnippetSummaryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: "Derived from the content." })
  title!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "Given by the author; shown instead of `title` when set.",
  })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true })
  repository!: string | null;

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

export class SnippetResponseDto extends SnippetSummaryResponseDto {
  @ApiProperty({
    description:
      "`git log -p` style text: the commits, each with its message and diff.",
  })
  content!: string;
}
