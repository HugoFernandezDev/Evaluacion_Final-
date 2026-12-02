package pe.edu.vallegrande.agropacayales.exception;

public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Correo o contraseña incorrectos, o usuario inactivo.");
    }
}
