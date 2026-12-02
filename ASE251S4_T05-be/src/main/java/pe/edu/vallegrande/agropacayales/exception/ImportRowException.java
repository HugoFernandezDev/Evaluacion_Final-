package pe.edu.vallegrande.agropacayales.exception;

public class ImportRowException extends RuntimeException {

    private static final String UNEXPECTED_ROW_TEMPLATE =
            "Fila %d: no se pudo procesar el registro. Revise el formato de sus valores e inténtelo nuevamente.";

    private final int rowNumber;

    private ImportRowException(int rowNumber, String message, Throwable cause) {
        super(message, cause);
        this.rowNumber = rowNumber;
    }

    // The cause is kept for the logs; users only see the safe message.
    public static ImportRowException unexpected(int rowNumber, Throwable cause) {
        return new ImportRowException(rowNumber, String.format(UNEXPECTED_ROW_TEMPLATE, rowNumber), cause);
    }

    public int getRowNumber() {
        return rowNumber;
    }
}
