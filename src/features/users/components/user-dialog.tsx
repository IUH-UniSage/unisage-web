import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff, Lock, Mail } from "lucide-react"
import { useMemo, useState } from "react"
import { useController, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { useDepartmentsQuery } from "@/features/departments/queries/use-queries"
import { useAccessLevelsQuery } from "@/features/access-level/queries/use-queries"
import { DepartmentAccessSection } from "@/features/users/components/department-access-section"
import {
  buildDepartmentIndex,
  findBranchesWithoutLeaf,
} from "@/features/users/utils/department-selection"
import {
  type AppUser,
  type CreateUserRequest,
  type UpdateUserRequest,
  type UserFormValues,
  userFormSchema,
} from "@/features/users/schemas/user-schemas"
import type { AccessRole } from "@/features/rbac/schemas/rbac-schemas"
import { applyFieldErrors, getErrorMessage } from "@/utils/error-handler"
import { cn } from "@/lib/utils"
import { FormPageActions } from "@/components/shared/page/page-actions"

type UserDialogProps = {
  isSaving: boolean
  /** The roles list is still loading: the form waits for it like for the departments. */
  isLoadingRoles?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateUserRequest | UpdateUserRequest) => Promise<void>
  open?: boolean
  roles: AccessRole[]
  user?: AppUser
}

/**
 * Waits for the role, department and access-level lists before mounting the form: the role
 * select and the department rows read their labels from them, and the department section seeds
 * its rows once at mount - rendered earlier they showed an empty role and raw department ids.
 */
export function UserDialog({
  isLoadingRoles = false,
  ...props
}: UserDialogProps) {
  const departmentsQuery = useDepartmentsQuery()
  const accessLevelsQuery = useAccessLevelsQuery()

  if (
    isLoadingRoles ||
    departmentsQuery.isPending ||
    accessLevelsQuery.isPending
  ) {
    return (
      <div aria-label="Đang tải biểu mẫu người dùng" className="space-y-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    )
  }

  return <UserForm {...props} />
}

function UserForm({
  isSaving,
  onOpenChange,
  onSubmit,
  roles,
  user,
}: UserDialogProps) {
  const isEdit = Boolean(user)
  const [showPassword, setShowPassword] = useState(false)
  const departmentsQuery = useDepartmentsQuery()
  const accessLevelsQuery = useAccessLevelsQuery()
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
    setValue,
    watch,
  } = useForm<UserFormValues>({
    defaultValues: {
      accessLevelId: user?.accessLevelId ?? undefined,
      code: user?.code ?? undefined,
      departmentAccesses:
        user?.departmentAccesses?.map((access) => ({
          accessLevel: access.accessLevel ?? 0,
          departmentId: access.departmentId,
        })) ?? [],
      email: user?.email ?? "",
      firstName: user?.firstName ?? "",
      gender: user?.gender ?? undefined,
      lastName: user?.lastName ?? "",
      password: "",
      phone: user?.phone ?? "",
      roleId: user?.roleId ?? undefined,
    },
    resolver: zodResolver(userFormSchema),
  })
  const isBusy = isSaving || isSubmitting

  const departmentAccessesField = useController({
    control,
    name: "departmentAccesses",
  })
  const departmentAccesses = useMemo(
    () => departmentAccessesField.field.value ?? [],
    [departmentAccessesField.field.value]
  )
  const departmentTree = useMemo(
    () => departmentsQuery.data ?? [],
    [departmentsQuery.data]
  )

  const handleCancel = () => {
    onOpenChange(false)
  }

  const submit = async (values: UserFormValues) => {
    const formDepartmentAccesses = values.departmentAccesses ?? []
    const departmentIds = formDepartmentAccesses.map(
      (access) => access.departmentId
    )
    // Same rule as the backend: at least one leaf unit, and no parent unit without one of its
    // leaves (e.g. "Khoa CNTT" needs a "Bộ môn" of that faculty too).
    const branchesWithoutLeaf = findBranchesWithoutLeaf(
      departmentIds,
      buildDepartmentIndex(departmentTree)
    )
    if (branchesWithoutLeaf === null) {
      setError("departmentAccesses", {
        message:
          "Người dùng phải thuộc ít nhất một phòng ban cấp cuối (ví dụ một bộ môn trong khoa).",
      })
      return
    }
    if (branchesWithoutLeaf.length > 0) {
      setError("departmentAccesses", {
        message: `Chọn thêm ít nhất một đơn vị trực thuộc cho: ${branchesWithoutLeaf.join(", ")}.`,
      })
      return
    }

    if (new Set(departmentIds).size !== departmentIds.length) {
      setError("root", {
        message:
          "Mỗi phòng ban chỉ được gán một lần. Vui lòng kiểm tra lại danh sách phòng ban.",
      })
      return
    }

    const accessLevelIdByLevel = new Map(
      (accessLevelsQuery.data ?? []).map((accessLevel) => [
        accessLevel.level,
        accessLevel.id,
      ])
    )
    const departmentAccesses: {
      accessLevelId: string
      departmentId: string
    }[] = []
    for (const access of formDepartmentAccesses) {
      const accessLevelId = accessLevelIdByLevel.get(access.accessLevel)
      if (!accessLevelId) {
        setError("root", {
          message:
            "Một hoặc nhiều phòng ban chưa được chọn cấp độ hợp lệ. Vui lòng kiểm tra lại.",
        })
        return
      }
      departmentAccesses.push({
        accessLevelId,
        departmentId: access.departmentId,
      })
    }

    try {
      if (isEdit) {
        const updatePayload: UpdateUserRequest = {
          accessLevelId: values.accessLevelId,
          departmentAccesses,
          email: values.email,
          firstName: values.firstName,
          gender: values.gender,
          lastName: values.lastName,
          phone: values.phone,
          roleId: values.roleId ?? undefined,
        }
        await onSubmit(updatePayload)
      } else {
        if (!values.password || values.password.length < 8) {
          setError("password", {
            message: "Mật khẩu phải có ít nhất 8 ký tự.",
          })
          return
        }
        if (!values.roleId) {
          setError("roleId", {
            message: "Vui lòng chọn một vai trò.",
          })
          return
        }
        const createPayload: CreateUserRequest = {
          accessLevelId: values.accessLevelId,
          code: values.code,
          departmentAccesses,
          email: values.email,
          firstName: values.firstName,
          gender: values.gender,
          lastName: values.lastName,
          password: values.password,
          phone: values.phone,
          roleId: values.roleId,
        }
        await onSubmit(createPayload)
      }
    } catch (error) {
      if (!applyFieldErrors(error, setError)) {
        setError("root", { message: getErrorMessage(error) })
      }
    }
  }

  const displayName = isEdit
    ? [user?.firstName, user?.lastName].filter(Boolean).join(" ")
    : ""

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div
        {...tourAnchor(TOUR_ANCHORS.pageHeader)}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">
            Quản trị · Người dùng
          </p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">
            {isEdit
              ? `Chỉnh sửa người dùng — ${displayName || user?.email}`
              : "Thêm người dùng mới"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cấu hình thông tin cá nhân, tài khoản và gán vai trò trong hệ thống
            UniSage.
          </p>
        </div>

        <div
          {...tourAnchor(TOUR_ANCHORS.pageActions)}
          className="self-end sm:self-center"
        >
          <FormPageActions
            formId="user-form"
            isBusy={isBusy}
            onCancel={handleCancel}
            submitLabel={isEdit ? "Lưu thay đổi" : "Tạo người dùng"}
          />
        </div>
      </div>

      <form
        className="space-y-6"
        id="user-form"
        onSubmit={(event) => void handleSubmit(submit)(event)}
      >
        <Card className="border bg-card shadow-none">
          <CardContent className="space-y-6 pt-6">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Thông tin cá nhân & liên hệ
            </p>
            {/* Name fields */}
            <div
              {...tourAnchor(TOUR_ANCHORS.userFormName)}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-2">
                <Label htmlFor="user-lastname">
                  Họ <span className="translate-y-0.5 text-destructive">*</span>
                </Label>
                <Input
                  aria-invalid={Boolean(errors.lastName)}
                  autoFocus
                  id="user-lastname"
                  placeholder="VD: Nguyễn"
                  {...register("lastName")}
                />
                {errors.lastName ? (
                  <p className="text-xs text-destructive">
                    {errors.lastName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-firstname">
                  Tên{" "}
                  <span className="translate-y-0.5 text-destructive">*</span>
                </Label>
                <Input
                  aria-invalid={Boolean(errors.firstName)}
                  id="user-firstname"
                  placeholder="VD: Văn An"
                  {...register("firstName")}
                />
                {errors.firstName ? (
                  <p className="text-xs text-destructive">
                    {errors.firstName.message}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Email & Phone */}
            <div
              {...tourAnchor(TOUR_ANCHORS.userFormContact)}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-2">
                <Label htmlFor="user-email">
                  Email đăng nhập{" "}
                  <span className="translate-y-0.5 text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    aria-invalid={Boolean(errors.email)}
                    className="pl-9"
                    id="user-email"
                    placeholder="VD: ten.ho@example.edu.vn"
                    type="email"
                    {...register("email")}
                  />
                </div>
                {errors.email ? (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-phone">Số điện thoại</Label>
                <Input
                  id="user-phone"
                  placeholder="VD: 0901 234 567"
                  type="tel"
                  {...register("phone")}
                />
              </div>
            </div>

            {/* Code & Password */}
            <div
              {...tourAnchor(TOUR_ANCHORS.userFormAccount)}
              className={cn("grid gap-4", !isEdit && "sm:grid-cols-2")}
            >
              <div className="space-y-2">
                <Label htmlFor="user-code">Mã GV/SV (Mã định danh)</Label>
                <Input
                  id="user-code"
                  placeholder="VD: 20012345, GV001"
                  readOnly={isEdit}
                  {...register("code")}
                  className={cn(isEdit && "cursor-not-allowed bg-muted")}
                />
                {isEdit ? (
                  <p className="text-xs text-muted-foreground">
                    Mã định danh không thể thay đổi sau khi tạo.
                  </p>
                ) : null}
              </div>

              {!isEdit ? (
                <div className="space-y-2">
                  <Label htmlFor="user-password">
                    Mật khẩu khởi tạo{" "}
                    <span className="translate-y-0.5 text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      aria-invalid={Boolean(errors.password)}
                      className="pr-10 pl-9"
                      id="user-password"
                      placeholder="Tối thiểu 8 ký tự"
                      type={showPassword ? "text" : "password"}
                      {...register("password")}
                    />
                    <Button
                      aria-label={
                        showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                      className="absolute top-0.5 right-0.5 size-8 text-muted-foreground"
                      onClick={() => setShowPassword((current) => !current)}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="size-4" />
                      ) : (
                        <Eye aria-hidden="true" className="size-4" />
                      )}
                    </Button>
                  </div>
                  {errors.password ? (
                    <p className="text-xs text-destructive">
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Role & Department Access */}
            <div className="space-y-4 border-t pt-6">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Phân quyền & phòng ban
              </p>
              <div
                {...tourAnchor(TOUR_ANCHORS.userFormRole)}
                className="space-y-2"
              >
                <Label htmlFor="user-role">
                  Vai trò hệ thống{" "}
                  <span className="translate-y-0.5 text-destructive">*</span>
                </Label>
                <Select
                  onValueChange={(value) =>
                    setValue("roleId", value, { shouldDirty: true })
                  }
                  value={watch("roleId") ?? ""}
                >
                  <SelectTrigger className="w-full" id="user-role">
                    <SelectValue placeholder="Chọn vai trò cho tài khoản" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles
                      .filter((role) => role.isActive)
                      .map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                          {role.description ? ` — ${role.description}` : ""}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {errors.roleId ? (
                  <p className="text-xs text-destructive">
                    {errors.roleId.message}
                  </p>
                ) : null}
              </div>

              <div
                {...tourAnchor(TOUR_ANCHORS.userFormDepartments)}
                className="space-y-2"
              >
                <Label>Quyền truy cập phòng ban</Label>
                <DepartmentAccessSection
                  onChange={(next) =>
                    departmentAccessesField.field.onChange(next)
                  }
                  tree={departmentTree}
                  value={departmentAccesses}
                />
                {errors.departmentAccesses?.message ? (
                  <p className="text-xs text-destructive" role="alert">
                    {errors.departmentAccesses.message}
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {errors.root?.message ? (
          <p
            className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm font-medium text-destructive"
            role="alert"
          >
            {errors.root.message}
          </p>
        ) : null}

        <div className="border-t pt-4">
          <FormPageActions
            isBusy={isBusy}
            onCancel={handleCancel}
            submitLabel={isEdit ? "Lưu thay đổi" : "Tạo người dùng"}
          />
        </div>
      </form>
    </div>
  )
}
