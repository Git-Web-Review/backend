import { ApiProperty } from "@nestjs/swagger";
import { ReviewDiffResponseDto } from "./review-diff-file-response.dto";

export class ReviewSnapshotCommitDto {
  @ApiProperty()
  hash!: string;

  @ApiProperty({ description: "The full commit message." })
  message!: string;

  @ApiProperty()
  authorName!: string;

  @ApiProperty()
  authorEmail!: string;

  @ApiProperty({ type: () => ReviewDiffResponseDto })
  gitDiff!: ReviewDiffResponseDto;
}

export class ReviewSnapshotResponseDto {
  @ApiProperty()
  gitwebUrl!: string;

  @ApiProperty({ type: String, nullable: true })
  sourceProject!: string | null;

  @ApiProperty({ type: String, nullable: true })
  sourceBranch!: string | null;

  @ApiProperty({ type: String, nullable: true })
  fetchError!: string | null;

  @ApiProperty({
    type: () => [ReviewSnapshotCommitDto],
    description:
      "The commit of a commit link, or the commits of a branch link, oldest first, with their full patches.",
  })
  commits!: ReviewSnapshotCommitDto[];
}
