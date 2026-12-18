import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ReviewCommentSide } from "@prisma/client";
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { IsPlainText } from "../../common/validators/text.validators";
import { ReviewUserSummaryResponseDto } from "../../reviews/dto/review-user-summary-response.dto";

export class SnapshotCommentMessageDto {
  @ApiProperty({ example: "This should handle the error path too." })
  @IsString()
  @MaxLength(10000)
  @IsPlainText()
  message!: string;
}

export class CreateSnapshotCommentDto extends SnapshotCommentMessageDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: "The commit's hash, or `#<index>` for a pasted commit without one.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  commitHash?: string | null;

  @ApiProperty()
  @IsString()
  @MaxLength(1000)
  filePath!: string;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: "Omitted for a comment on the whole file.",
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  lineNumber?: number | null;

  @ApiPropertyOptional({ enum: ReviewCommentSide, enumName: "ReviewCommentSide" })
  @IsOptional()
  @IsEnum(ReviewCommentSide)
  side?: ReviewCommentSide;
}

export class SetSnapshotCommentDoneDto {
  @ApiProperty()
  @IsBoolean()
  done!: boolean;
}

/** One message; `commentId` is its thread, whose location and state it repeats. */
export class SnapshotCommentResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: "The thread: the id of its first message." })
  commentId!: string;

  @ApiProperty({ type: String, nullable: true })
  commitHash!: string | null;

  @ApiProperty({ type: String, nullable: true })
  filePath!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  lineNumber!: number | null;

  @ApiProperty({ enum: ReviewCommentSide, enumName: "ReviewCommentSide" })
  side!: ReviewCommentSide;

  @ApiProperty({ type: () => ReviewUserSummaryResponseDto })
  author!: ReviewUserSummaryResponseDto;

  @ApiProperty()
  done!: boolean;

  @ApiProperty({ type: () => ReviewUserSummaryResponseDto, nullable: true })
  doneBy!: ReviewUserSummaryResponseDto | null;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  doneAt!: Date | null;

  @ApiProperty()
  message!: string;

  @ApiProperty()
  createdAt!: Date;
}
