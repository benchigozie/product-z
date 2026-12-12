import {
    registerDecorator,
    ValidationArguments,
    ValidationOptions,
  } from 'class-validator';
  
  export function IsValidRelationshipDates(
    validationOptions?: ValidationOptions,
  ) {
    return function (object: object, propertyName: string) {
      registerDecorator({
        name: 'isValidRelationshipDates',
        target: object.constructor,
        propertyName,
        options: validationOptions,
        validator: {
          validate(value: unknown, args: ValidationArguments) {
            const dto = args.object as {
              startedAt?: string;
              endsAt?: string;
            };
  
            if (!dto.endsAt) {
              return true;
            }
  
            if (!dto.startedAt) {
              return true;
            }
  
            const startedAt = Date.parse(dto.startedAt);
            const endsAt = Date.parse(dto.endsAt);
  
            if (Number.isNaN(startedAt) || Number.isNaN(endsAt)) {
              return true;
            }
  
            return endsAt >= startedAt;
          },
  
          defaultMessage() {
            return 'endsAt must be greater than or equal to startedAt';
          },
        },
      });
    };
  }