output "state_bucket" {
  description = "Terraform state bucket for all stacks (D15)."
  value       = aws_s3_bucket.state.bucket
}

output "plan_role_arn" {
  description = "Role for terraform plan in GitHub Actions (M2-S03)."
  value       = aws_iam_role.plan.arn
}

output "apply_role_arn" {
  description = "Role for apply/destroy in the GitHub dev environment (M2-S04)."
  value       = aws_iam_role.apply.arn
}

output "region" {
  value = var.region
}
